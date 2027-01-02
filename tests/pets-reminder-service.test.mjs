/**
 * 模拟系统时间、电源与浮层，验证同一条 IPC 操作不会影响新的气泡。
 */
import assert from "node:assert/strict";
import test from "node:test";

import {
  createPet,
  parseHome
} from "@/modules/pets/domain";
import markCare from "@/modules/pets/reminders/markCare";

import mockPetMain from "./helpers/mockPetMain.mjs";
import {
  app,
  data,
  BrowserWindow,
  ipcMain,
  powerMonitor
} from "./helpers/petReminders.mjs";

const loader = mockPetMain(true);

const {
  default: registerPetReminders
} = await import("@/modules/pets/reminders/main/registerPetReminders");

loader.deregister();

test("提醒合入新事项时拒绝旧气泡的关闭、延后和查看操作", t => {
  let now = 0;

  t.mock.method(Date, "now", () => {
    return now;
  });
  t.after(() => {
    app.emit("will-quit");
    ipcMain.removeAllListeners();
  });
  const main = new BrowserWindow({});

  const pet = new BrowserWindow({});

  main.webContents.ipc.handle = t.mock.fn();
  pet.showInactive();
  data.pets = parseHome(null, now);
  data.pets.cat.roaming = true;
  const items = {
    tasks: [
      {
        id: "a",
        at: 1000,
        type: "tasks",
        title: "提交"
      }
    ],
    calendar: [
      {
        id: "b",
        at: 2000,
        type: "calendar",
        title: "开会"
      }
    ]
  };

  const open = t.mock.fn();

  const service = registerPetReminders({
    main,
    items,
    desktop: () => {
      return pet;
    },
    enabled: () => {
      return {
        pets: true,
        tasks: true,
        calendar: true
      };
    },
    open
  });

  const card = () => {
    return pet.webContents.send.mock.calls.at(-1)?.arguments[1];
  };

  service.reload();
  now = 1000;
  service.tick();
  const first = card();

  assert.equal(first.items.length, 1);
  now = 2000;
  service.tick();
  const merged = card();

  assert.equal(merged.items.length, 2);

  for (const choice of [
    "tasks",
    "later",
    "dismiss"
  ]) {
    ipcMain.emit("pets:decide", {
      sender: pet.webContents
    }, first.token, choice);
  }

  assert.equal(open.mock.callCount(), 0);
  assert.equal(card(), merged);
  assert.notEqual(merged.token, first.token);
  items.tasks = structuredClone(items.tasks);
  service.tick();
  assert.equal(card(), merged);
  ipcMain.emit("pets:decide", {
    sender: pet.webContents
  }, merged.token, "calendar");
  assert.equal(open.mock.callCount(), 1);
  assert.equal(card(), undefined);
});

test("双宠物只提示一次，截图后事务优先，隐藏标题，延后重检和休眠重置", t => {
  const minute = 60_000;

  let now = 0;

  t.mock.method(performance, "now", () => {
    return now;
  });
  t.mock.method(Date, "now", () => {
    return now;
  });
  t.after(() => {
    app.emit("will-quit");
    ipcMain.removeAllListeners();
    assert.deepEqual(powerMonitor.eventNames(), []);
  });
  const main = new BrowserWindow({});

  const pet = new BrowserWindow({});

  let change;

  main.webContents.ipc.handle = (_name, handler) => {
    change = handler;
  };

  const items = {
    tasks: [
      {
        type: "tasks",
        id: "a",
        at: 40 * minute,
        title: "提交"
      }
    ],
    calendar: [
      {
        type: "calendar",
        id: "b",
        at: 40 * minute,
        title: "会议"
      }
    ]
  };

  const enabled = {
    pets: true,
    tasks: true,
    calendar: true
  };

  const open = t.mock.fn();

  const service = registerPetReminders({
    main,
    desktop: () => {
      return pet;
    },
    items,
    enabled: () => {
      return enabled;
    },
    open
  });

  data.pets = parseHome(null, now);
  data.pets.dog.roaming = true;
  data.pets.cat.roaming = true;
  service.reload();
  change({}, {
    tasks: true,
    calendar: true,
    rest: true,
    care: false,
    showTitle: false
  });
  assert.equal(data.pets.reminders.rest, true);

  const card = () => {
    return pet.webContents.send.mock.calls.at(-1)?.arguments[1];
  };

  const decide = (action, token = card().token) => {
    ipcMain.emit("pets:decide", {
      sender: pet.webContents
    }, token, action);
  };

  now = 40 * minute;
  service.tick();
  assert.equal(card(), undefined);
  pet.showInactive();
  service.tick();
  const first = card();

  assert.equal(first.mode, "agenda");
  assert.equal(first.kind, "cat");
  assert.equal(first.items.length, 2);
  assert.equal(first.items[0].title, "");
  service.tick();
  assert.equal(pet.webContents.send.mock.callCount(), 1);
  data.pets.cat.roaming = false;
  data.pets.dog.roaming = false;
  data.pets.turtle = {
    ...createPet("turtle", now),
    roaming: true
  };
  markCare(data.pets);
  service.tick();
  assert.equal(card().kind, "turtle");
  assert.notEqual(card().token, first.token);
  assert.deepEqual(card().items, first.items);
  decide("dismiss", first.token);
  assert.equal(card().mode, "agenda");
  decide("later");
  assert.equal(card().mode, "rest");
  assert.equal(card().kind, "turtle");
  decide("dismiss", first.token);
  assert.equal(card().mode, "rest");
  decide("later");
  assert.equal(card(), undefined);
  items.tasks = [];
  now += 10 * minute;
  service.tick();
  assert.equal(card().items.length, 1);
  decide("calendar");
  assert.equal(open.mock.callCount(), 1);
  assert.equal(card().later, false);
  decide("accept");
  assert.equal(card().mode, "accepted");
  decide("dismiss");
  assert.equal(card(), undefined);
  now += 45 * minute;
  service.tick();
  assert.equal(card(), undefined);
  powerMonitor.emit("lock-screen");
  powerMonitor.emit("suspend");
  now += 6 * minute;
  powerMonitor.emit("resume");
  assert.equal(card(), undefined);
  powerMonitor.emit("unlock-screen");
  now += 40 * minute;
  service.tick();
  assert.equal(card().mode, "rest");
  enabled.pets = false;
  service.tick();
  assert.equal(card(), undefined);
  enabled.pets = true;
  service.tick();
  assert.equal(card(), undefined);
});
