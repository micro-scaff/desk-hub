/**
 * 模拟系统时间、电源与浮层，验证同一条 IPC 操作不会影响新的气泡。
 */
import assert from "node:assert/strict";
import {
  registerHooks
} from "node:module";
import test from "node:test";

import {
  createPet,
  parseHome
} from "@/modules/pets/domain";
import markCare from "@/modules/pets/reminders/markCare";

import {
  app,
  data,
  BrowserWindow,
  ipcMain,
  powerMonitor
} from "./helpers/petReminders.mjs";

const fake = new URL("helpers/petReminders.mjs", import.meta.url).href;

const loader = registerHooks({
  resolve(id, context, next) {
    return id === "electron" || id === "@/platform/storage" ? {
      shortCircuit: true,
      url: fake
    } : next(id, context);
  }
});

const {
  default: registerPetReminders
} = await import("@/modules/pets/reminders/main/registerPetReminders");

loader.deregister();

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
