/**
 * 使用真实文件、迁移通道和 Excel 备份验证选项提交及异步保护。
 */
import assert from "node:assert/strict";
import {
  EventEmitter
} from "node:events";
import fs from "node:fs";
import {
  registerHooks,
  syncBuiltinESMExports
} from "node:module";
import {
  tmpdir
} from "node:os";
import {
  join
} from "node:path";
import test from "node:test";

import {
  decodeExcel,
  encodeExcel
} from "@/app/main/transfer/excel";
import {
  defaultSettings
} from "@/settings/schema";

import {
  app,
  dialog,
  ipcMain
} from "./helpers/transferHost.mjs";

const fake = new URL("helpers/transferHost.mjs", import.meta.url).href;

const hooks = registerHooks({
  resolve(id, context, next) {
    return id === "electron" ? {
      url: fake,
      shortCircuit: true
    } : next(id, context);
  }
});

const {
  default: transferFile
} = await import("@/app/main/transfer/transferFile");

const {
  default: registerTransfer
} = await import("@/app/main/transfer/registerTransfer");

const {
  pathFor, readData, writeData
} = await import("@/platform/storage");

hooks.deregister();

function setup(t) {
  const root = fs.mkdtempSync(join(tmpdir(), "desk-hub-excel-"));

  const settings = defaultSettings(process.platform === "darwin");

  const base = {
    settings,
    tasks: [],
    calendar: [],
    notes: [],
    pets: null
  };

  app.getPath = () => {
    return root;
  };

  t.after(() => {
    fs.rmSync(root, {
      recursive: true,
      force: true
    });
  });
  writeData("settings", settings);
  writeData("tasks", []);
  // eslint-disable-next-line unicorn/prefer-event-target -- 被测窗口使用原生导航事件接口。
  const contents = new EventEmitter();

  contents.send = t.mock.fn();
  const main = {
    webContents: contents,
    isDestroyed: () => {
      return false;
    }
  };

  const host = {
    getSettings: () => {
      return settings;
    },
    saveSettings: t.mock.fn((_value, persist) => {
      persist();
    }),
    updateTasks: t.mock.fn(),
    refreshAgenda: t.mock.fn(),
    refreshPets: t.mock.fn(),
    isNoteOpen: () => {
      return false;
    }
  };

  registerTransfer(main, host);

  const call = (channel, ...args) => {
    return ipcMain.handlers.get(`transfer:${channel}`)({
      sender: contents
    }, ...args);
  };

  return {
    root,
    base,
    main,
    host,
    call
  };
}

async function preview(context) {
  const file = join(context.root, "incoming.xlsx");

  const incoming = {
    ...context.base,
    tasks: [
      {
        id: "1",
        title: "导入待办",
        due: "",
        done: false
      }
    ]
  };

  fs.writeFileSync(file, await encodeExcel(incoming));

  dialog.showOpenDialog = async () => {
    return {
      canceled: false,
      filePaths: [
        file
      ]
    };
  };

  return context.call("preview");
}

test("系统对话框仅使用 xlsx，导出二进制文件可还原，取消和 CSV 均不会写入", async t => {
  const context = setup(t);

  const target = join(context.root, "saved.xlsx");

  dialog.showSaveDialog = async (_main, options) => {
    assert.ok(options.defaultPath.endsWith(".xlsx"));
    assert.deepEqual(options.filters[0].extensions, [
      "xlsx"
    ]);

    return {
      canceled: false,
      filePath: target
    };
  };

  assert.equal(await context.call("export"), true);
  assert.deepEqual(await decodeExcel(fs.readFileSync(target)), context.base);

  dialog.showSaveDialog = async () => {
    return {
      canceled: true
    };
  };

  assert.equal(await context.call("export"), false);

  dialog.showSaveDialog = async () => {
    return {
      canceled: false,
      filePath: join(context.root, "bad.csv")
    };
  };

  await assert.rejects(context.call("export"), /xlsx/);
  assert.equal(fs.existsSync(join(context.root, "bad.csv")), false);

  dialog.showOpenDialog = async () => {
    return {
      canceled: false,
      filePaths: [
        join(context.root, "old.csv")
      ]
    };
  };

  await assert.rejects(context.call("preview"), /xlsx/);

  dialog.showOpenDialog = async () => {
    return {
      canceled: true,
      filePaths: []
    };
  };

  assert.equal(await context.call("preview"), null);
});

test("Excel 编码期间目标被修改或新建时，导出保留外部写入内容并允许重新选择", async t => {
  const context = setup(t);

  const target = join(context.root, "saved.xlsx");

  dialog.showSaveDialog = async () => {
    return {
      canceled: false,
      filePath: target
    };
  };

  const encoder = t.mock.method(transferFile, "encode", async () => {
    fs.writeFileSync(target, "其他程序写入的新内容");

    return Buffer.from("迁移数据");
  });

  await assert.rejects(context.call("export"), /已变化/);
  assert.equal(fs.readFileSync(target, "utf8"), "其他程序写入的新内容");
  fs.writeFileSync(target, "旧文件");
  await assert.rejects(context.call("export"), /已变化/);
  assert.equal(fs.readFileSync(target, "utf8"), "其他程序写入的新内容");
  encoder.mock.restore();
  assert.equal(await context.call("export"), true);
  assert.deepEqual(await decodeExcel(fs.readFileSync(target)), context.base);

  if (process.platform !== "win32") {
    assert.equal(fs.statSync(target).mode & 0o077, 0);
  }
});

test("切换主文档使未完成的预览失效，渲染进程退出后不能提交此前的令牌", async t => {
  const context = setup(t);

  const {
    webContents
  } = context.main;

  await preview(context);
  const reading = context.call("preview");

  webContents.emit("did-start-navigation", {}, "file:///new", false, true);
  await assert.rejects(reading, /导入窗口已变化/);
  const valid = await context.call("preview");

  webContents.emit("render-process-gone");
  await assert.rejects(context.call("apply", valid.token, [
    "tasks"
  ]), /预览已失效/);
  assert.deepEqual(readData("tasks"), []);
  assert.equal(fs.existsSync(join(context.root, "backups")), false);
});

test("仅提交所选类别并生成可重新导入的 Excel 快照，令牌不可重复使用", async t => {
  const context = setup(t);

  const file = await preview(context);

  await context.call("apply", file.token, [
    "tasks"
  ]);
  const backup = join(context.root, "backups", "before-import.xlsx");

  assert.deepEqual(await decodeExcel(fs.readFileSync(backup)), context.base);
  assert.equal(readData("tasks")[0].title, "导入待办");
  assert.deepEqual(readData("settings"), context.base.settings);
  assert.equal(context.host.updateTasks.mock.callCount(), 1);
  assert.equal(context.host.saveSettings.mock.callCount(), 0);
  assert.equal(context.host.refreshPets.mock.callCount(), 0);
  assert.deepEqual(context.main.webContents.send.mock.calls[0].arguments, [
    "transfer:imported",
    [
      "tasks"
    ]
  ]);
  assert.equal(fs.existsSync(join(context.root, "backups", "before-import.csv")), false);
  await assert.rejects(context.call("apply", file.token, [
    "tasks"
  ]), /预览已失效/);
});

test("备份生成期间阻止重复操作，本机数据变化时停止提交并保留旧备份", async t => {
  const context = setup(t);

  const file = await preview(context);

  const backup = join(context.root, "backups", "before-import.xlsx");

  const old = await encodeExcel(context.base);

  fs.mkdirSync(join(context.root, "backups"));
  fs.writeFileSync(backup, old);
  const gate = Promise.withResolvers();

  t.mock.method(transferFile, "encode", async value => {
    await gate.promise;

    return encodeExcel(value);
  });
  const applying = context.call("apply", file.token, [
    "tasks"
  ]);

  await assert.rejects(context.call("export"), /请先完成/);
  const changed = [
    {
      id: "live",
      title: "刚刚保存",
      done: false,
      due: ""
    }
  ];

  writeData("tasks", changed);
  gate.resolve();
  await assert.rejects(applying, /本机数据已变化/);
  assert.deepEqual(readData("tasks"), changed);
  assert.deepEqual(fs.readFileSync(backup), Buffer.from(old));
  assert.equal(context.host.updateTasks.mock.callCount(), 0);
});

test("异步备份期间主文档导航会使导入失效", async t => {
  const context = setup(t);

  const file = await preview(context);

  const gate = Promise.withResolvers();

  t.mock.method(transferFile, "encode", async value => {
    await gate.promise;

    return encodeExcel(value);
  });
  const applying = context.call("apply", file.token, [
    "tasks"
  ]);

  context.main.webContents.emit("did-start-navigation", {
    isMainFrame: true,
    isSameDocument: false
  });
  gate.resolve();
  await assert.rejects(applying, /导入窗口已变化/);
  assert.deepEqual(readData("tasks"), []);
  assert.equal(fs.existsSync(join(context.root, "backups")), false);
});

test("写入失败会恢复真实二进制 Excel 备份和原有存档", async t => {
  const context = setup(t);

  const file = await preview(context);

  const backup = join(context.root, "backups", "before-import.xlsx");

  const oldSnapshot = {
    ...context.base,
    calendar: [
      {
        id: "old",
        title: "旧备份",
        date: "2026-12-28",
        time: ""
      }
    ]
  };

  const old = await encodeExcel(oldSnapshot);

  fs.mkdirSync(join(context.root, "backups"));
  fs.writeFileSync(backup, old);
  const move = fs.renameSync;

  t.mock.method(fs, "renameSync", (source, target) => {
    if (target === pathFor("tasks")) {
      throw new Error("模拟存档被锁定");
    }

    move(source, target);
  });
  syncBuiltinESMExports();
  t.after(() => {
    t.mock.restoreAll(); syncBuiltinESMExports();
  });
  await assert.rejects(context.call("apply", file.token, [
    "tasks"
  ]), /原有数据已保留/);
  assert.deepEqual(readData("tasks"), []);
  assert.deepEqual(fs.readFileSync(backup), Buffer.from(old));
  assert.deepEqual(await decodeExcel(fs.readFileSync(backup)), oldSnapshot);
  assert.equal(context.host.updateTasks.mock.callCount(), 0);
});

test("真实迁移通道恢复 Markdown 原图，再导出仍带图，文字未变也可以补图", async t => {
  const context = setup(t);

  const {
    default: sharp
  } = await import("sharp");

  const png = new Uint8Array(await sharp({
    create: {
      width: 3,
      height: 2,
      channels: 4,
      background: "red"
    }
  }).png().toBuffer());

  const path = "images/20261228123456.png";

  const incoming = {
    ...context.base,
    tasks: [
      {
        id: "image-task",
        title: "带图待办",
        due: "",
        done: false,
        description: `![原图](${path})`
      }
    ]
  };

  const file = join(context.root, "with-images.xlsx");

  fs.writeFileSync(file, await encodeExcel(incoming, [
    {
      path,
      data: png,
      keys: [
        "tasks"
      ]
    }
  ]));

  dialog.showOpenDialog = async () => {
    return {
      canceled: false,
      filePaths: [
        file
      ]
    };
  };

  const selected = await context.call("preview");

  assert.equal(selected.items.find(item => {
    return item.key === "tasks";
  }).images, 1);
  await context.call("apply", selected.token, [
    "tasks"
  ]);
  const imagePath = join(context.root, "resources", path);

  assert.deepEqual(fs.readFileSync(imagePath), Buffer.from(png));
  const exported = join(context.root, "exported.xlsx");

  dialog.showSaveDialog = async () => {
    return {
      canceled: false,
      filePath: exported
    };
  };

  await context.call("export");
  const decoded = await decodeExcel(fs.readFileSync(exported));

  assert.deepEqual(decoded.images[0].data, png);
  assert.equal(decoded.tasks[0].description, incoming.tasks[0].description);
  fs.unlinkSync(imagePath);

  dialog.showOpenDialog = async () => {
    return {
      canceled: false,
      filePaths: [
        exported
      ]
    };
  };

  const repair = await context.call("preview");

  const item = repair.items.find(entry => {
    return entry.key === "tasks";
  });

  assert.equal(item.added + item.updated, 0);
  assert.equal(item.images, 1);
  await context.call("apply", repair.token, [
    "tasks"
  ]);
  assert.deepEqual(fs.readFileSync(imagePath), Buffer.from(png));
});
