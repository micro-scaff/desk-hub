/**
 * 验证图片、批量文件和录制字幕的默认命名与另存为行为。
 */
import {
  unzipSync
} from "fflate";

import assert from "node:assert/strict";
import fs from "node:fs/promises";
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

import imageFileName from "@/shared/utils/imageFileName";
import saveExport from "@/platform/files/saveExport";

// 仅替换 Electron 和画布渲染，使用真实文件系统、导出逻辑和 ZIP 编解码。
const fake = `data:text/javascript,${encodeURIComponent(`
  export const handlers = {};
  export const ipcMain = { handle(key, handler) { handlers[key] = handler; } };
  export const BrowserWindow = { fromWebContents: () => ({}) };
  export const clipboard = {};
  export const nativeImage = {};
  export const dialog = {
    showOpenDialog() {
      return { canceled: !dialog.folder, filePaths: [dialog.folder] };
    },
    showSaveDialog(owner, options) {
      dialog.options = options;
      return { canceled: !dialog.filePath, filePath: dialog.filePath };
    }
  };
  export default function markImage(item) {
    return item.canvas ?? { toBlob(callback) { callback(item.blob); } };
  }
`)}`;

const loader = registerHooks({
  resolve(specifier, context, next) {
    return specifier === "electron" || specifier === "./markImage"
      ? {
        shortCircuit: true,
        url: fake
      }
      : next(specifier, context);
  }
});

const {
  default: registerImageIo
} = await import("@/platform/images/registerImageIo");

const {
  default: registerFileExport
} = await import("@/platform/files/registerFileExport");

const {
  default: archiveImages
} = await import("@/modules/batch-watermark/utils/archiveImages");

const {
  default: registerOfficeOutput
} = await import("@/shared/office/main/registerOutput");

const {
  handlers, dialog, ipcMain
} = await import(fake);

loader.deregister();
const bytes = new Uint8Array([
  1
]);

const date = new Date(2026, 11, 31, 23, 59, 59, 750);

function freeze(t) {
  t.mock.timers.enable({
    apis: [
      "Date"
    ],
    now: date.getTime()
  });
}

test("文件名取本地年月日时分秒并补零，跨分钟和跨年不改变起始时间", () => {
  assert.equal(imageFileName("webp", new Date(2026, 0, 2, 3, 4, 5)), "20260102030405.webp");
  assert.equal(imageFileName("jpg", date, 1), "20270101000000.jpg");
  assert.equal(imageFileName("png", date, 61), "20270101000100.png");
  assert.equal(imageFileName("jpeg", date), "20261231235959.jpeg");
});

test("手动保存和图片文件导出使用默认目录，重名时顺延到下一可用秒，取消后原文件不变", async t => {
  freeze(t);
  const root = await fs.mkdtemp(join(tmpdir(), "DeskHub 图片-"));

  t.after(() => {
    delete dialog.filePath;

    return fs.rm(root, {
      recursive: true,
      force: true
    });
  });

  async function directory() {
    return root;
  }

  registerImageIo(undefined, directory);
  registerFileExport(directory);
  const first = join(root, "20261231235959.png");

  await fs.writeFile(first, "原图");
  await fs.writeFile(join(root, "20270101000000.png"), "下一张");
  assert.equal(await handlers["image:save"]({}, bytes, "png"), false);
  assert.equal(dialog.options.defaultPath, join(root, "20270101000001.png"));
  assert.equal(await handlers["file:export"]({}, bytes, "原图.PNG"), false);
  assert.equal(dialog.options.defaultPath, join(root, "20270101000001.png"));
  assert.equal(await fs.readFile(first, "utf8"), "原图");
  const files = await fs.readdir(root);

  assert.equal(files.length, 2);
  dialog.filePath = join(root, "手动命名.png");
  assert.equal(await handlers["image:save"]({}, bytes, "png"), true);
  assert.deepEqual(await fs.readFile(dialog.filePath), Buffer.from(bytes));
});

test("录制字幕保留短横线时间和同秒序号，普通文档仍按原规则清洗冒号", async t => {
  registerFileExport();
  const root = await fs.mkdtemp(join(tmpdir(), "DeskHub 字幕-"));

  t.after(() => {
    delete dialog.filePath;

    return fs.rm(root, {
      recursive: true,
      force: true
    });
  });

  /**
   * 验证单独字幕与配套字幕的建议名称，实际文件写入临时目录。
   * @param extension 字幕文件扩展名。
   * @param stem 保存录制时确定的时间名称。
   * @returns {Promise<void>} 文件对话框和写入结果检查完成。
   */
  async function check(extension, stem = "2026-12-31-15-33-10") {
    const name = `${stem}.${extension}`;

    dialog.filePath = join(root, name);
    assert.equal(await handlers["file:export"]({}, bytes, name), true);
    assert.equal(dialog.options.defaultPath, name);
    assert.deepEqual(await fs.readFile(dialog.filePath), Buffer.from(bytes));
  }

  await check("srt");
  await check("vtt");
  await check("txt");
  await check("srt", "2026-12-31-15-33-10-2");
  delete dialog.filePath;
  assert.equal(await handlers["file:export"]({}, bytes, "2026-12-31 15:33:10.pdf"), false);
  assert.equal(dialog.options.defaultPath, "2026-12-31 15_33_10.pdf");
});

test("目录不可用或未配置时图片另存为仍预填时间文件名，普通文件不读取图片目录", async t => {
  freeze(t);
  const unavailable = t.mock.fn(async () => {
    throw new Error("目录不可用");
  });

  registerImageIo();
  registerFileExport(unavailable);
  assert.equal(await handlers["image:save"]({}, bytes, "jpg"), false);
  assert.equal(dialog.options.defaultPath, "20261231235959.jpg");
  assert.equal(await handlers["file:export"]({}, bytes, "水印图片.zip"), false);
  assert.equal(dialog.options.defaultPath, "水印图片.zip");
  assert.equal(await handlers["file:export"]({}, bytes, "报表:12月.pdf"), false);
  assert.equal(dialog.options.defaultPath, "报表_12月.pdf");
  assert.equal(unavailable.mock.callCount(), 0);

  for (const ext of [
    "png",
    "jpg",
    "jpeg",
    "webp"
  ]) {
    // eslint-disable-next-line no-await-in-loop -- 按顺序检查每次打开的保存对话框。
    assert.equal(await handlers["file:export"]({}, bytes, `原图.${ext}`), false);
    assert.equal(dialog.options.defaultPath, `20261231235959.${ext}`);
    assert.deepEqual(dialog.options.filters[0].extensions, [
      ext
    ]);
  }

  assert.equal(unavailable.mock.callCount(), 4);
});

test("水印 ZIP 内同名图片按输入顺序逐秒命名，跨年无覆盖，原文件名不变", async t => {
  freeze(t);
  const items = [
    "a",
    "b",
    "c"
  ].map(value => {
    return Object.freeze({
      name: "同名.png",
      blob: new Blob([
        value
      ])
    });
  });

  const files = unzipSync(await archiveImages(items, {}));

  assert.deepEqual(Object.keys(files), [
    "20261231235959.png",
    "20270101000000.png",
    "20270101000001.png"
  ]);
  assert.equal(Buffer.concat(Object.values(files)).toString(), "abc");
});

test("批量水印编码失败也释放临时画布，后续图片不再处理", async t => {
  const canvas = {
    width: 1024,
    toBlob(done) {
      done(null);
    }
  };

  const pending = {
    toBlob: t.mock.fn()
  };

  await assert.rejects(archiveImages([
    {
      canvas
    },
    {
      canvas: pending
    }
  ], {}), /图片编码失败/);
  assert.equal(canvas.width, 0);
  assert.equal(pending.toBlob.mock.callCount(), 0);
});

test("写入成功才通知一次独立导出，取消、失败与已有结果的副本不计次", async t => {
  const root = await fs.mkdtemp(join(tmpdir(), "DeskHub 导出-"));

  t.after(() => {
    delete dialog.filePath;

    return fs.rm(root, {
      recursive: true,
      force: true
    });
  });
  const done = t.mock.fn();

  registerFileExport(undefined, done);
  assert.equal(await handlers["file:export"]({}, bytes, "取消.pdf"), false);
  dialog.filePath = root;
  await assert.rejects(handlers["file:export"]({}, bytes, "失败.pdf"));
  dialog.filePath = join(root, "提取副本.txt");
  assert.equal(await handlers["file:export"]({}, bytes, "提取副本.txt", "copy"), true);
  assert.equal(done.mock.callCount(), 0);
  dialog.filePath = join(root, "结果.zip");
  assert.equal(await handlers["file:export"]({}, bytes, "结果.zip"), true);
  assert.equal(done.mock.callCount(), 1);
  assert.deepEqual(await fs.readFile(dialog.filePath), Buffer.from(bytes));
});

test("覆盖导出写入中断时保留原文，成功时保留权限，临时文件随操作结束清理", async t => {
  const root = await fs.mkdtemp(join(tmpdir(), "DeskHub 另存-"));

  const target = join(root, "原文.txt");

  t.after(() => {
    return fs.rm(root, {
      recursive: true,
      force: true
    });
  });
  await fs.writeFile(target, "原内容", {
    mode: 0o600
  });
  const {
    open
  } = fs;

  t.mock.method(fs, "open", async (...args) => {
    const file = await open(...args);

    const write = file.writeFile.bind(file);

    file.writeFile = async () => {
      await write("只写了一部分");

      throw new Error("模拟磁盘空间不足");
    };

    return file;
  });
  syncBuiltinESMExports();

  try {
    await assert.rejects(saveExport(target, bytes), /磁盘空间不足/);
  } finally {
    t.mock.restoreAll();
    syncBuiltinESMExports();
  }

  assert.equal(await fs.readFile(target, "utf8"), "原内容");
  const saving = saveExport(target, bytes);

  await assert.rejects(saveExport(target, Buffer.from("并发覆盖")), /正在保存中/);
  await saving;
  assert.deepEqual(await fs.readFile(target), Buffer.from(bytes));

  if (process.platform !== "win32") {
    const info = await fs.stat(target);

    assert.equal(info.mode & 0o777, 0o600);
  }

  assert.deepEqual(await fs.readdir(root), [
    "原文.txt"
  ]);
});

test("批量转换仅在全部文件写入且明确结束后通知一次，空批次、失败和中止均不通知", async t => {
  dialog.folder = await fs.mkdtemp(join(tmpdir(), "DeskHub 批量转换-"));
  t.after(() => {
    const cleanup = fs.rm(dialog.folder, {
      recursive: true,
      force: true
    });

    delete dialog.folder;

    return cleanup;
  });
  const done = t.mock.fn();

  registerOfficeOutput({
    webContents: {
      ipc: ipcMain,
      on: t.mock.fn()
    }
  }, done);
  const start = handlers["office:begin-folder"];

  const write = handlers["office:write"];

  const finish = handlers["office:end-folder"];

  finish({}, await start(), true);
  const canceled = await start();

  await write({}, canceled, "成功后取消.pdf", bytes);
  finish({}, canceled, false);
  const failed = await start();

  await write({}, failed, "第一份.pdf", bytes);
  await assert.rejects(write({}, failed, "第二份.pdf", new Uint8Array()));
  finish({}, failed, true);
  const success = await start();

  await write({}, success, "一.pdf", bytes);
  await write({}, success, "二.pdf", bytes);
  assert.equal(done.mock.callCount(), 0);
  finish({}, success, true);
  finish({}, success, true);
  assert.equal(done.mock.callCount(), 1);
  await assert.rejects(write({}, success, "多余.pdf", bytes));
});
