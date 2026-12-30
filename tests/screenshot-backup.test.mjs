/** 只替换系统窗口和保存对话框，选区交付、IPC 鉴权、归档与重启读取均使用实际实现。 */
import sharp from "sharp";

import assert from "node:assert/strict";
import {
  mkdtemp,
  readFile,
  readdir,
  rm,
  writeFile
} from "node:fs/promises";
import {
  registerHooks
} from "node:module";
import {
  tmpdir
} from "node:os";
import {
  join
} from "node:path";
import test from "node:test";

import config from "@/modules/screenshot/main/output/config";
import historyFiles from "@/modules/screenshot/main/output/historyFiles";

const fake = `data:text/javascript,${encodeURIComponent(`
  export const handlers = {};
  export const ipcMain = {handle: (name, f) => {handlers[name] = f;}};
  export const app = {};
  export const dialog = {};
  export const shell = {};
  export const BrowserWindow = {fromWebContents: () => ({})};
`)}`;

const loader = registerHooks({
  resolve(name, ctx, next) {
    return name === "electron" ? {
      url: fake,
      shortCircuit: true
    } : next(name, ctx);
  }
});

const {
  default: register
} = await import("@/modules/screenshot/main/output/registerOutput");

const {
  default: saveCaptured
} = await import("@/modules/screenshot/main/output/saveCaptured");

const {
  default: performOutput
} = await import("@/shared/capture/utils/output/performOutput");

const {
  app, dialog, handlers, shell
} = await import(fake);

loader.deregister();
const png = await sharp({
  create: {
    width: 23,
    height: 12,
    channels: 4,
    background: "#006633"
  }
}).png().toBuffer();

async function setup(t) {
  const root = await mkdtemp(join(tmpdir(), "deskhub-backup-"));

  t.after(() => {
    return rm(root, {
      recursive: true,
      force: true
    });
  });

  const sender = {
    id: 1,
    send: t.mock.fn()
  };

  const main = {
    webContents: sender,
    isDestroyed: () => {
      return false;
    }
  };

  app.getPath = () => {
    return root;
  };

  dialog.showMessageBox = t.mock.fn();
  shell.showItemInFolder = t.mock.fn();

  function restart() {
    register(() => {
      return main;
    }, id => {
      return id === 2;
    });
  }

  restart();

  return {
    root,
    restart,
    sender,
    folder: join(root, "desk-hub"),
    history: join(root, "modules", "screenshot", "history"),
    output: (action, bytes = png) => {
      return handlers["output:finish"]({
        sender: {
          id: 2
        }
      }, action, bytes);
    },
    invoke: (action, ...args) => {
      return handlers[`output:${action}`]({
        sender
      }, ...args);
    }
  };
}

test("关闭备份只交付选区画布，成功后以取消退出，不复制、记忆或替换主窗口", async t => {
  const {
    output, invoke, restart, sender
  } = await setup(t);

  const drawImage = t.mock.fn();

  const context = {
    drawImage,
    scale: t.mock.fn(),
    translate: t.mock.fn(),
    beginPath: t.mock.fn(),
    roundRect: t.mock.fn(),
    clip: t.mock.fn()
  };

  const cancel = t.mock.fn();

  const document = {
    createElement: () => {
      return {
        getContext: () => {
          return context;
        },
        toBlob: done => {
          return done(new Blob([
            png
          ]));
        }
      };
    }
  };

  const window = {
    deskHub: {
      capture: {
        cancel
      },
      output: {
        finish: output
      }
    }
  };

  Object.defineProperties(globalThis, {
    document: {
      configurable: true,
      value: document
    },
    window: {
      configurable: true,
      value: window
    }
  });
  t.after(() => {
    delete globalThis.window;
    delete globalThis.document;
  });
  const canvas = {
    width: 500,
    height: 350
  };

  const selection = {
    x: 200,
    y: 60,
    width: 23,
    height: 12
  };

  await performOutput("backup", {
    overlay: true,
    canvas,
    selection,
    style: {
      radius: 0,
      shadow: 0,
      border: 0,
      margin: 0
    }
  });
  assert.deepEqual(drawImage.mock.calls[0].arguments, [
    canvas,
    200,
    60,
    23,
    12,
    0,
    0,
    23,
    12
  ]);
  assert.equal(cancel.mock.callCount(), 1);
  assert.deepEqual(cancel.mock.calls[0].arguments, []);
  assert.deepEqual(sender.send.mock.calls[0].arguments, [
    "output:changed"
  ]);
  restart();
  assert.deepEqual(await invoke("cache-stats"), {
    count: 1,
    bytes: png.length
  });
  const [
    item
  ] = await invoke("history");

  assert.ok(item.cached && !item.saved);
  const data = await invoke("read", item.id);

  assert.deepEqual(data.png, png);
  await assert.rejects(invoke("finish", "backup", png), /窗口/u);
  await assert.rejects(output("backup", Buffer.alloc(9)), /格式/u);
  assert.throws(() => {
    return handlers["output:remove"]({
      sender: {
        id: 2
      }
    }, "cache");
  }, /主窗口/u);
  await invoke("remove", "cache");
  assert.deepEqual(await invoke("history"), []);
});

test("截图完成、另存、快存与滚动成图只引用一份原图，清空缓存和历史保留原文件", async t => {
  const {
    output, invoke, restart, folder, history
  } = await setup(t);

  config.update({
    automatic: [
      "capture",
      "copy"
    ]
  });
  await output("backup");
  await output("copy");
  await output("quick");
  await saveCaptured(png, true, new AbortController().signal);
  const path = join(folder, "手动保存.png");

  dialog.showSaveDialog = () => {
    return {
      canceled: true
    };
  };

  assert.equal(await output("saveAs"), false);

  dialog.showSaveDialog = () => {
    return {
      canceled: false,
      filePath: path
    };
  };

  assert.equal(await output("saveAs"), true);
  restart();
  const items = await invoke("history");

  assert.equal(items.length, 5);
  assert.ok(items.every(item => {
    return item.saved && !item.cached;
  }));
  assert.deepEqual(await readdir(history), [
    "references.json"
  ]);
  const files = await readdir(folder);

  assert.equal(files.length, 5);
  await invoke("reveal", items[0].id);
  assert.equal(shell.showItemInFolder.mock.calls[0].arguments[0], path);
  await invoke("remove", "cache");
  assert.deepEqual(await invoke("history"), items);
  await invoke("remove", "all");
  assert.deepEqual(await invoke("history"), []);
  assert.deepEqual(await readFile(path), png);
  assert.deepEqual(await readdir(folder), files);
});

test("仅开启复制时退出走缓存，自动保存失败也可恢复；快存回退另存后不缓存", async t => {
  const {
    root, output, invoke
  } = await setup(t);

  config.update({
    automatic: [
      "copy"
    ]
  });
  await output("backup");
  config.selectDirectory(join(root, "已断开"));
  config.update({
    automatic: [
      "capture"
    ]
  });
  await output("backup");
  assert.equal(dialog.showMessageBox.mock.callCount(), 1);
  const stats = await invoke("cache-stats");

  assert.equal(stats.count, 2);

  dialog.showSaveDialog = () => {
    return {
      canceled: false,
      filePath: join(root, "恢复.png")
    };
  };

  await output("quick");
  const [
    item
  ] = await invoke("history");

  assert.ok(item.saved);
  assert.deepEqual(await invoke("cache-stats"), stats);
});

test("缓存也写入失败时关闭请求失败，恢复后可以重试且只归档一次", async t => {
  const {
    output, invoke, history
  } = await setup(t);

  await invoke("update", {
    automatic: []
  });
  await writeFile(history, "占用缓存目录");
  await assert.rejects(output("backup"), /备份/u);
  assert.deepEqual(await invoke("history"), []);
  await rm(history);
  assert.equal(await output("backup"), true);
  const items = await invoke("history");

  assert.equal(items.length, 1);
});

test("旧缓存暂时无法清理时关闭备份仍然成功，下一次写入继续收回超额空间", async t => {
  const {
    output, invoke
  } = await setup(t);

  await Promise.all(Array.from({
    length: 24
  }, () => {
    return output("backup");
  }));
  const blocked = t.mock.method(historyFiles, "removeCache", async () => {
    throw new Error("旧文件被占用");
  });

  assert.equal(await output("backup"), true);
  const before = await invoke("cache-stats");

  assert.equal(before.count, 25);
  assert.match(dialog.showMessageBox.mock.calls[0].arguments[0].detail, /已备份.*清理/u);
  blocked.mock.restore();
  assert.equal(await output("backup"), true);
  const after = await invoke("cache-stats");

  assert.equal(after.count, 24);
  assert.equal(dialog.showMessageBox.mock.callCount(), 1);
});
