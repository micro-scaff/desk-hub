/**
 * 只替换系统窗口和保存对话框，选区交付、IPC 鉴权、归档与重启读取均使用实际实现。
 */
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
  app, dialog, handlers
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

test("截图副本无法取得画布上下文时不写入空白图片，编码失败时也回收临时画布", async t => {
  const finish = t.mock.fn();

  const temporary = {
    getContext: () => {
      return null;
    },
    toBlob(done) {
      done(new Blob([
        png
      ]));
    }
  };

  Object.defineProperties(globalThis, {
    document: {
      configurable: true,
      value: {
        createElement: () => {
          return temporary;
        }
      }
    },
    window: {
      configurable: true,
      value: {
        deskHub: {
          output: {
            finish
          }
        }
      }
    }
  });
  t.after(() => {
    delete globalThis.window;
    delete globalThis.document;
  });
  const options = {
    canvas: {
      width: 100,
      height: 80
    },
    image: {},
    selection: {
      x: 5,
      y: 6,
      width: 23,
      height: 12
    },
    style: {
      radius: 0,
      margin: 0,
      border: 0,
      shadow: 0
    },
    marks: []
  };

  await assert.rejects(performOutput("draft", options), /无法创建画布/u);
  assert.equal(temporary.width, 0);

  temporary.getContext = () => {
    return {
      drawImage: t.mock.fn(),
      scale: t.mock.fn(),
      translate: t.mock.fn(),
      beginPath: t.mock.fn(),
      roundRect: t.mock.fn(),
      clip: t.mock.fn()
    };
  };

  temporary.toBlob = done => {
    done(null);
  };

  await assert.rejects(performOutput("save", options), /图片编码失败/u);
  assert.equal(temporary.width, 0);
  assert.equal(finish.mock.callCount(), 0);
  assert.equal(options.canvas.width, 100);
});

/**
 * 建立使用临时系统图片目录和真实归档逻辑的截图测试环境。
 * @param t 测试上下文，用于模拟窗口和回收临时目录。
 * @returns 保存路径、重启方法与输出操作。
 */
async function setup(t) {
  const root = await mkdtemp(join(tmpdir(), "deskhub-backup-"));

  t.after(() => {
    return rm(root, {
      recursive: true,
      force: true
    });
  });

  const sender = {
    id: 1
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
    folder: join(root, "DeskHub"),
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

test("关闭备份只交付选区画布，默认仅保留在本次历史，不复制、记忆或替换主窗口", async t => {
  const {
    output, invoke, restart, history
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
  const items = await invoke("history");

  assert.equal(items.length, 1);
  assert.equal(items[0].saved, false);
  const data = await invoke("read", items[0].id);

  assert.deepEqual(Buffer.from(data.png), png);
  await assert.rejects(readdir(history), /ENOENT/u);
  await assert.rejects(invoke("finish", "backup", png), /窗口/u);
  await assert.rejects(output("backup", Buffer.alloc(9)), /格式/u);
  assert.throws(() => {
    return handlers["output:remove"]({
      sender: {
        id: 2
      }
    }, "all");
  }, /主窗口/u);
  restart();
  assert.deepEqual(await invoke("history"), []);
});

test("开启磁盘历史后，关闭、复制、快存和另存各写一次输出和历史，滚动成图仅自动保存", async t => {
  const {
    output, invoke, restart, folder, history
  } = await setup(t);

  await invoke("update", {
    disk: true,
    automatic: [
      "capture",
      "copy"
    ]
  });
  await output("backup");
  await output("copy");
  await output("quick");
  await saveCaptured(png, true, new AbortController().signal);
  const before = await invoke("history");

  assert.equal(before.length, 3);
  const path = join(folder, "手动保存.png");

  dialog.showSaveDialog = () => {
    return {
      canceled: true
    };
  };

  assert.equal(await output("saveAs"), false);
  assert.deepEqual(await invoke("history"), before);

  dialog.showSaveDialog = () => {
    return {
      canceled: false,
      filePath: path
    };
  };

  assert.equal(await output("saveAs"), true);
  restart();
  const items = await invoke("history");

  assert.equal(items.length, 4);
  assert.ok(items.every(item => {
    return item.saved;
  }));
  assert.deepEqual(new Set(await readdir(history)), new Set(items.map(item => {
    return item.id;
  })));
  assert.deepEqual(await readFile(join(history, items[0].id)), png);
  const files = await readdir(folder);

  assert.equal(files.length, 5);
  await invoke("remove", "all");
  assert.deepEqual(await invoke("history"), []);
  assert.deepEqual(await readdir(history), []);
  assert.deepEqual(await readFile(path), png);
  assert.deepEqual(await readdir(folder), files);
});

test("仅开启复制时关闭不自动保存，自动保存失败和快存回退另存不影响内存历史", async t => {
  const {
    root, output, invoke, restart, folder
  } = await setup(t);

  config.update({
    automatic: [
      "copy"
    ]
  });
  await output("backup");
  await assert.rejects(readdir(folder), /ENOENT/u);
  config.selectDirectory(join(root, "已断开"));
  config.update({
    automatic: [
      "capture"
    ]
  });
  await output("backup");
  assert.equal(dialog.showMessageBox.mock.callCount(), 1);
  const before = await invoke("history");

  assert.equal(before.length, 2);
  const data = await invoke("read", before[0].id);

  assert.deepEqual(data.png, png);

  dialog.showSaveDialog = () => {
    return {
      canceled: false,
      filePath: join(root, "恢复.png")
    };
  };

  await output("quick");
  const after = await invoke("history");

  assert.equal(after.length, 3);
  assert.ok(after.every(item => {
    return !item.saved;
  }));
  restart();
  assert.deepEqual(await invoke("history"), []);
  assert.deepEqual(await readFile(join(root, "恢复.png")), png);
});

test("历史和自动保存均无法写入时关闭请求失败，恢复后可以重试且只归档一次", async t => {
  const {
    root, output, invoke, history
  } = await setup(t);

  await invoke("update", {
    disk: true
  });
  await writeFile(history, "占用历史目录");
  await assert.rejects(output("backup"), /备份/u);
  config.selectDirectory(join(root, "已断开"));
  await invoke("update", {
    automatic: [
      "capture"
    ]
  });
  await assert.rejects(output("backup"), /备份/u);
  assert.deepEqual(await invoke("history"), []);
  await rm(history);
  assert.equal(await output("backup"), true);
  const items = await invoke("history");

  assert.equal(items.length, 1);
});

test("自动保存成功时即使磁盘历史不可写也允许关闭，原图已独立保存", async t => {
  const {
    output, invoke, history, folder
  } = await setup(t);

  await invoke("update", {
    disk: true,
    automatic: [
      "capture"
    ]
  });
  await writeFile(history, "占用历史目录");
  assert.equal(await output("backup"), true);
  assert.deepEqual(await invoke("history"), []);
  assert.equal(dialog.showMessageBox.mock.callCount(), 1);
  const files = await readdir(folder);

  assert.equal(files.length, 1);
  assert.deepEqual(await readFile(join(folder, files[0])), png);
});

test("关闭备份沿用历史保留天数，过期后只删除磁盘历史", async t => {
  const {
    output, invoke, history, restart, folder
  } = await setup(t);

  await invoke("update", {
    disk: true,
    days: 1,
    automatic: [
      "capture"
    ]
  });
  await output("backup");
  const [
    item
  ] = await invoke("history");

  t.mock.method(Date, "now", () => {
    return item.created + 86_400_001;
  });
  restart();
  assert.deepEqual(await invoke("history"), []);
  assert.deepEqual(await readdir(history), []);
  const files = await readdir(folder);

  assert.equal(files.length, 1);
  assert.deepEqual(await readFile(join(folder, files[0])), png);
});
