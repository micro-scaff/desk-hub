/**
 * 使用模拟时钟和窗口验证照顾提示到落盘的完整链路。
 */
import assert from "node:assert/strict";
import {
  registerHooks
} from "node:module";
import test from "node:test";

import {
  parseHome
} from "@/modules/pets/domain";
import markCare from "@/modules/pets/reminders/markCare";

import {
  app,
  BrowserWindow,
  data,
  ipcMain,
  powerMonitor,
  writeData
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

const {
  default: registerHome
} = await import("@/modules/pets/main/registerHome");

loader.deregister();

function fixture(t, initial = {}) {
  let now = 0;

  t.mock.method(performance, "now", () => {
    return now;
  });
  t.mock.method(Date, "now", () => {
    return now;
  });
  t.mock.method(Math, "random", () => {
    return 0.5;
  });
  t.after(() => {
    app.emit("will-quit");
    ipcMain.removeAllListeners();
    data.readOnly = false;
  });
  data.pets = parseHome(null, now);
  Object.assign(data.pets.cat, {
    xp: 9,
    roaming: true,
    fullness: 9,
    mood: 0,
    ...initial
  });

  const main = new BrowserWindow({});

  const pet = new BrowserWindow({});

  pet.showInactive();
  let settings;

  main.webContents.ipc.handle = (_key, handler) => {
    settings = handler;
  };

  const handlers = {};

  ipcMain.handle = (key, handler) => {
    handlers[key] = handler;
  };

  const desktop = () => {
    return pet;
  };

  const care = registerHome(main, desktop, () => {
    return true;
  }, (home, _kind, _action, reaction) => {
    writeData("pets", home);
    markCare(home, reaction);
  });

  const service = registerPetReminders({
    main,
    desktop,
    care,
    items: {
      tasks: [],
      calendar: []
    },
    enabled: () => {
      return {
        pets: true
      };
    }
  });

  service.reload();

  const card = () => {
    return settings({}).card;
  };

  function advance(amount) {
    now += amount;
    service.tick();

    return card();
  }

  return {
    advance,
    card,
    settings,
    update: (kind, action) => {
      return handlers["pets:update"]({
        sender: main.webContents
      }, kind, action);
    },
    reaction: kind => {
      return handlers["pets:reaction"]({
        sender: pet.webContents
      }, kind);
    },
    choose: (action, token = card().token, sender = pet.webContents) => {
      ipcMain.emit("pets:decide", {
        sender
      }, token, action);
    }
  };
}

test("只推荐可执行的操作，喂食过期扣一次成长值，不影响另一只宠物或有效次数", t => {
  const {
    advance, choose, card
  } = fixture(t);

  assert.equal(advance(44_999), undefined);
  const tip = advance(1);

  assert.equal(tip.care, "feed");
  assert.equal(tip.kind, "cat");
  assert.equal(tip.name, data.pets.cat.name);
  choose("care", tip.token, {});
  assert.equal(card(), tip);
  choose("dismiss");
  choose("care", tip.token);
  assert.equal(advance(59_999), undefined);
  assert.equal(data.pets.cat.xp, 9);
  advance(1);
  assert.equal(data.pets.cat.xp, 8);
  advance(1000);
  assert.equal(data.pets.cat.xp, 8);
  assert.equal(data.pets.dog.xp, 0);
  assert.deepEqual(data.pets.usage, {
    days: []
  });
  assert.equal(advance(838_999), undefined);
  assert.equal(advance(1).care, "feed");
});

test("只显示仓鼠时，照顾提示、单独结算与动作反馈均归属仓鼠", t => {
  const {
    advance, choose, reaction, update
  } = fixture(t, {
    roaming: false
  });

  const home = update("hamster", "adopt");

  update("hamster", "toggle");
  assert.equal(advance(0), undefined);
  const tip = advance(45_000);

  assert.equal(tip.kind, "hamster");
  assert.equal(tip.care, "feed");
  assert.equal(tip.name, home.hamster.name);
  choose("care");
  assert.equal(data.pets.hamster.xp, 8);
  assert.deepEqual(data.pets.cat, home.cat);
  assert.equal(reaction("hamster").pose, "feed");
  assert.equal(reaction("cat"), undefined);
});

test("点气泡喂食同步奖励和计时，旧令牌及伪造扣分不能再次结算", t => {
  const {
    advance, choose, reaction, update
  } = fixture(t);

  const tip = advance(45_000);

  choose("care");
  choose("dismiss", tip.token);
  choose("care", tip.token);
  assert.equal(data.pets.cat.xp, 17);
  assert.equal(data.pets.usage.pending.count, 1);
  assert.equal(reaction("cat").pose, "feed");
  assert.equal(reaction("cat").until, 105_000);
  assert.throws(() => {
    update("cat", "missedFeed");
  }, /未知/u);
  advance(60_000);
  assert.equal(reaction("cat"), undefined);
  assert.equal(data.pets.cat.xp, 17);
});

test("宽限期在庭院喂对宠物即取消，换动作不误扣，猫狗的计时互不覆盖", t => {
  const {
    advance, choose, update, reaction
  } = fixture(t);

  advance(45_000);
  choose("dismiss");
  advance(59_999);
  update("cat", "feed");
  update("dog", "rest");
  assert.equal(reaction("dog").until, 284_999);
  assert.equal(reaction("cat").pose, "feed");
  advance(1);
  assert.equal(data.pets.cat.xp, 17);
  update("cat", "rest");
  advance(180_000);
  assert.equal(reaction("cat"), undefined);
  assert.equal(data.pets.cat.xp, 23);
});

test("喂另一只宠物不能抵消漏喂，成长值最低为零", t => {
  const {
    advance, choose, update
  } = fixture(t, {
    xp: 1
  });

  advance(45_000);
  choose("dismiss");
  update("dog", "feed");
  advance(60_000);
  assert.equal(data.pets.cat.xp, 0);
  assert.equal(data.pets.dog.xp, 8);
  advance(840_000);
  choose("dismiss");
  advance(60_000);
  assert.equal(data.pets.cat.xp, 0);
});

test("玩耍、睡觉建议可以忽略，不扣成长值", t => {
  const {
    advance, choose, update
  } = fixture(t, {
    fullness: 90,
    mood: 10,
    energy: 20
  });

  assert.equal(advance(45_000).care, "play");
  choose("dismiss");
  advance(60_000);
  assert.equal(data.pets.cat.xp, 9);
  update("cat", "play");
  assert.equal(advance(840_000).care, "rest");
  choose("dismiss");
  advance(60_000);
  assert.equal(data.pets.cat.xp, 21);
});

test("锁屏取消宽限期，关闭随机照顾立即撤回气泡，期间不扣分", t => {
  const {
    advance, choose, settings
  } = fixture(t);

  advance(45_000);
  choose("dismiss");
  powerMonitor.emit("lock-screen");
  advance(70_000);
  powerMonitor.emit("unlock-screen");
  assert.equal(advance(830_000).care, "feed");
  settings({}, {
    care: false
  });
  assert.equal(advance(1_000_000), undefined);
  assert.equal(data.pets.cat.xp, 9);
});

test("状态充足时不提示，照顾未结束也不催促", t => {
  const {
    advance, update
  } = fixture(t, {
    fullness: 98,
    energy: 95,
    mood: 95
  });

  assert.equal(advance(45_000), undefined);
  update("cat", "play");
  update("cat", "play");
  update("cat", "play");
  update("cat", "rest");
  assert.equal(advance(45_000), undefined);
  assert.equal(advance(135_000).care, "feed");
});

test("保存失败时显示错误提示，不自动扣分或发放奖励", t => {
  const {
    advance, choose, card
  } = fixture(t);

  const warning = t.mock.method(console, "warn", t.mock.fn());

  advance(45_000);
  data.readOnly = true;
  choose("care");
  assert.equal(warning.mock.callCount(), 1);
  assert.equal(card().mode, "care");
  assert.equal(card().care, undefined);
  data.readOnly = false;
  choose("dismiss");
  advance(60_000);
  assert.equal(data.pets.cat.xp, 9);
});
