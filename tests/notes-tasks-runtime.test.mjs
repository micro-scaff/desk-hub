/** 用内存存档和模拟系统时间验证便签更新、待办筛选和通知节拍。 */
import assert from "node:assert/strict";
import {
  registerHooks
} from "node:module";
import test from "node:test";

import noteCards from "@/modules/notes/utils/noteCards";
import taskSelection from "@/modules/tasks/utils/taskSelection";

import {
  app,
  BrowserWindow,
  data,
  ipcMain
} from "./helpers/petDesktop.mjs";

const desktop = new URL("helpers/petDesktop.mjs", import.meta.url);

const fake = `data:text/javascript,${encodeURIComponent(`
  import { mock } from "node:test";
  import { readData as read } from "${desktop}";
  export { app, ipcMain, writeData } from "${desktop}";
  export const readData = mock.fn(read);
  export const messages = [];
  export class Notification {
    static isSupported() { return true; }
    constructor(info) { this.info = info; }
    once() {}
    show() { messages.push(this.info.body); }
  }
`)}`;

const hooks = registerHooks({
  resolve(id, context, next) {
    return id === "electron" || id === "@/platform/storage" ? {
      shortCircuit: true,
      url: fake
    } : next(id, context);
  }
});

const {
  messages, readData
} = await import(fake);

const {
  registerReminders
} = await import("@/modules/tasks/main");

const {
  registerNotes
} = await import("@/modules/notes/main");

hooks.deregister();

test("便签单次保存只读取一次，下一次更新仍能保留外部新数据并阻止覆盖坏档", t => {
  ipcMain.on = t.mock.fn();
  const main = new BrowserWindow({});

  const note = new BrowserWindow({});

  registerNotes({
    main,
    create: () => {
      return note;
    }
  });
  data.notes = [];
  ipcMain["notes:open"]({
    sender: main.webContents
  });
  readData.mock.resetCalls();
  const patch = {
    ...data.notes[0],
    text: "修改"
  };

  const update = () => {
    ipcMain["notes:update"]({
      sender: note.webContents
    }, patch);
  };

  update();
  assert.equal(readData.mock.callCount(), 1);
  assert.equal(data.notes[0].text, "修改");
  data.notes.push({
    ...patch,
    id: "b",
    modified: 0,
    text: "外部更新"
  });
  update();
  assert.equal(readData.mock.callCount(), 2);
  assert.equal(data.notes.length, 2);
  assert.equal(noteCards(data.notes, "外部")[0].item.id, "b");
  data.notes.push(patch);
  assert.throws(update, /存档格式/u);
});

test("待办节拍不变，远期无需反复解析，编辑改期和重新启用不补发旧通知", t => {
  t.mock.timers.enable({
    apis: [
      "Date",
      "setInterval"
    ],
    now: 0
  });
  t.after(() => {
    app.emit("will-quit");
  });
  const parse = t.mock.method(Date, "parse");

  let enabled = true;

  const first = {
    id: "a",
    title: "提交",
    due: new Date(60_000).toISOString(),
    done: false
  };

  const second = {
    ...first,
    id: "b",
    title: "检查",
    description: "提交文档",
    done: true
  };

  const update = registerReminders(t.mock.fn(), () => {
    return enabled;
  }, false);

  update([
    first,
    second
  ]);
  t.mock.timers.tick(15_000);
  parse.mock.resetCalls();
  t.mock.timers.tick(15_000);
  assert.equal(parse.mock.callCount(), 0);
  assert.deepEqual(messages, []);
  t.mock.timers.tick(30_000);
  assert.deepEqual(messages, [
    "提交"
  ]);
  enabled = false;
  const moved = {
    ...first,
    due: new Date(75_000).toISOString()
  };

  update([
    moved
  ]);
  t.mock.timers.tick(15_000);
  enabled = true;
  t.mock.timers.tick(15_000);
  assert.deepEqual(messages, [
    "提交"
  ]);
  assert.deepEqual(taskSelection([
    first,
    second
  ], "提交", "已完成"), {
    total: 2,
    done: 1,
    visible: [
      second
    ]
  });
});
