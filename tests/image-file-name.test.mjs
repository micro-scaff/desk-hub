import {
  unzipSync
} from "fflate";

import assert from "node:assert/strict";
import fs from "node:fs/promises";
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

import imageFileName from "@/shared/utils/imageFileName";

// 仅替换 Electron 和画布渲染，使用真实文件系统、导出逻辑和 ZIP 编解码。
const fake = `data:text/javascript,${encodeURIComponent(`
  export const handlers = {};
  export const ipcMain = { handle(key, handler) { handlers[key] = handler; } };
  export const BrowserWindow = { fromWebContents: () => ({}) };
  export const clipboard = {};
  export const nativeImage = {};
  export const dialog = {
    showSaveDialog(owner, options) {
      dialog.options = options;
      return { canceled: !dialog.filePath, filePath: dialog.filePath };
    }
  };
  export default function markImage(item) {
    return { toBlob(callback) { callback(item.blob); } };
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
  handlers, dialog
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
