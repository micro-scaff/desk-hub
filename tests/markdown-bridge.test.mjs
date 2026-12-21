import sharp from "sharp";

import assert from "node:assert/strict";
import fs from "node:fs/promises";
import {
  join
} from "node:path";
import test from "node:test";

import {
  ipcRenderer,
  markdown,
  setup,
  shell
} from "./helpers/markdownDesktop.mjs";

const bytes = await sharp({
  create: {
    width: 3,
    height: 4,
    channels: 3,
    background: "red"
  }
}).png().toBuffer();

test("主窗口读写 userData/resources，读取失败不阻塞后续请求，其他窗口和子框架无权访问", async t => {
  const {
    folder, main, note
  } = await setup(t);

  ipcRenderer.from(note);
  await assert.rejects(markdown.saveImage(bytes), /主窗口/);
  ipcRenderer.from(main, {});
  await assert.rejects(markdown.saveImage(bytes), /主窗口/);
  ipcRenderer.from(main);
  const path = await markdown.saveImage(bytes);

  assert.match(path, /^images\/\d{14}\.png$/);
  const stored = await fs.readFile(join(folder, "resources", path));

  await assert.rejects(markdown.readImage("../settings.json"), /路径无效/);
  await assert.rejects(markdown.readImage("images/20201201000000.png"), /^Error: 图片丢失或损坏，请重新插入。$/);
  assert.deepEqual(await markdown.readImage(path), stored);
  ipcRenderer.from(main, null);
  await assert.rejects(markdown.readImage(path), /主窗口/);
  ipcRenderer.from(note);
  await assert.rejects(markdown.readImage(path), /主窗口/);
});

test("便签仅登记期间可读写共享图片，便签子框架和关闭后的窗口均不可操作", async t => {
  const {
    note, main, notes
  } = await setup(t);

  await ipcRenderer.invoke("notes:open");
  ipcRenderer.from(note);
  const item = await ipcRenderer.invoke("notes:read");

  assert.ok(notes.isNoteOpen(item.id));
  const path = await markdown.saveImage(bytes);

  const stored = await markdown.readImage(path);

  ipcRenderer.from(main);
  assert.deepEqual(await markdown.readImage(path), stored);
  ipcRenderer.from(note, {});
  await assert.rejects(markdown.readImage(path), /主窗口/);
  ipcRenderer.from(note);
  await ipcRenderer.invoke("notes:close");
  assert.equal(notes.isNoteOpen(item.id), false);
  await assert.rejects(markdown.readImage(path), /主窗口/);
  await assert.rejects(markdown.saveImage(bytes), /主窗口/);
});

test("链接仅授权给主窗口和登记便签的顶层文档，只将无凭据的规范网页地址交给系统", async t => {
  const {
    main, note
  } = await setup(t);

  const url = "https://EXAMPLE.org";

  ipcRenderer.from(note);
  await assert.rejects(markdown.openLink(url), /主窗口/);
  ipcRenderer.from(main, {});
  await assert.rejects(markdown.openLink(url), /主窗口/);
  ipcRenderer.from(main);
  await assert.rejects(markdown.openLink("javascript:alert(1)"), /网页链接/);
  await assert.rejects(markdown.openLink("file:///private/data"), /网页链接/);
  await assert.rejects(markdown.openLink("https://user:password@example.org/"), /网页链接/);
  await markdown.openLink(url);
  await ipcRenderer.invoke("notes:open");
  ipcRenderer.from(note, {});
  await assert.rejects(markdown.openLink(url), /主窗口/);
  ipcRenderer.from(note);
  // eslint-disable-next-line unicorn/prefer-https -- 用模拟系统验证两种合法的网页协议。
  const plain = "http://example.com/docs";

  await markdown.openLink(plain);
  await ipcRenderer.invoke("notes:close");
  await assert.rejects(markdown.openLink(url), /主窗口/);
  assert.deepEqual(shell.opened, [
    "https://example.org/",
    plain
  ]);
});

test("仅主窗口顶层可创建并打开固定的图片目录，系统报错会反馈给调用者", async t => {
  const {
    folder, main, note
  } = await setup(t);

  const target = join(folder, "resources", "images");

  await ipcRenderer.invoke("notes:open");
  ipcRenderer.from(note);
  await assert.rejects(markdown.openImages(), /主窗口/);
  ipcRenderer.from(main, {});
  await assert.rejects(markdown.openImages(), /主窗口/);
  assert.deepEqual(shell.paths, []);
  ipcRenderer.from(main);
  await ipcRenderer.invoke("markdown:open-images", "../settings.json");
  assert.deepEqual(await fs.readdir(target), []);
  assert.deepEqual(shell.paths, [
    target
  ]);
  shell.error = "系统无法打开目录";
  await assert.rejects(markdown.openImages(), /系统无法打开目录/);
});

test("打开图片目录时同样拒绝符号链接", {
  skip: process.platform === "win32"
}, async t => {
  const {
    folder
  } = await setup(t);

  await fs.mkdir(join(folder, "resources"));
  await fs.symlink(folder, join(folder, "resources", "images"));
  await assert.rejects(markdown.openImages(), /图片目录/);
  assert.deepEqual(shell.paths, []);
});
