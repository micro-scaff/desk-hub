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

test("便签窗口创建失败不留下空白记录，首次写入失败则回收未绑定的窗口", t => {
  ipcMain.on = t.mock.fn();
  const main = new BrowserWindow({});

  const note = new BrowserWindow({});

  const create = t.mock.fn(() => {
    return note;
  });

  create.mock.mockImplementationOnce(() => {
    throw new Error("创建失败");
  });
  registerNotes({
    main,
    create
  });

  const open = () => {
    ipcMain["notes:open"]({
      sender: main.webContents
    });
  };

  data.notes = [];
  assert.throws(open, /创建失败/u);
  assert.deepEqual(data.notes, []);
  data.readOnly = true;

  try {
    assert.throws(open, /写入失败/u);
    assert.equal(note.isDestroyed(), true);
    assert.deepEqual(data.notes, []);
    assert.equal(main.webContents.send.mock.callCount(), 0);
  } finally {
    data.readOnly = false;
  }
});

test("便签主窗通知失败不应把已落盘的修改报告为保存失败", t => {
  ipcMain.on = t.mock.fn();
  const main = new BrowserWindow({});

  const note = new BrowserWindow({});

  const onEdited = t.mock.fn();

  registerNotes({
    main,
    onEdited,
    create: () => {
      return note;
    }
  });
  data.notes = [];
  ipcMain["notes:open"]({
    sender: main.webContents
  });
  main.webContents.send.mock.mockImplementationOnce(() => {
    throw new Error("主窗口正在重新加载");
  });
  t.mock.method(console, "warn", t.mock.fn());
  ipcMain["notes:update"]({
    sender: note.webContents
  }, {
    ...data.notes[0],
    text: "已保存的修改"
  });
  assert.equal(data.notes[0].text, "已保存的修改");
  assert.equal(onEdited.mock.callCount(), 1);
});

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

test("两次检查间补录的过期待办不提醒，原本等待通知的同期限任务仍能按时合并", t => {
  t.mock.timers.enable({
    apis: [
      "setInterval",
      "Date"
    ],
    now: 55_000
  });
  t.after(() => {
    app.emit("will-quit");
  });
  const update = registerReminders(t.mock.fn(), () => {
    return true;
  }, false);

  const task = {
    id: "a",
    title: "原有任务",
    due: new Date(60_000).toISOString(),
    done: false
  };

  const count = messages.length;

  update([
    task
  ]);
  t.mock.timers.tick(10_000);
  update([
    {
      ...task,
      title: "更新后的标题"
    },
    {
      ...task,
      id: "b",
      title: "补录旧事项"
    }
  ]);
  t.mock.timers.tick(5000);
  assert.deepEqual(messages.slice(count), [
    "更新后的标题"
  ]);
});

test("时钟回拨不会重复通知已到期事项，当下新建的事项仍会提醒", t => {
  let now = 0;

  t.mock.method(Date, "now", () => {
    return now;
  });
  t.mock.timers.enable({
    apis: [
      "setInterval"
    ]
  });
  t.after(() => {
    app.emit("will-quit");
  });
  const update = registerReminders(t.mock.fn(), () => {
    return true;
  }, false);

  const task = {
    id: "a",
    title: "只提醒一次",
    due: new Date(60_000).toISOString(),
    done: false
  };

  const count = messages.length;

  update([
    task
  ]);
  now = 60_000;
  t.mock.timers.tick(15_000);
  now = 10_000;
  update([
    task,
    {
      ...task,
      id: "b",
      title: "回拨后新建",
      due: new Date(30_000).toISOString()
    }
  ]);
  t.mock.timers.tick(15_000);
  now = 30_000;
  t.mock.timers.tick(15_000);
  now = 60_000;
  t.mock.timers.tick(15_000);
  assert.deepEqual(messages.slice(count), [
    "只提醒一次",
    "回拨后新建"
  ]);
});
