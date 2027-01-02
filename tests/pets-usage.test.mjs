/**
 * 按本地日历自测计次、双条件成长、版本隔离与 Excel 合并。
 */
import assert from "node:assert/strict";
import {
  registerHooks
} from "node:module";
import test from "node:test";

import {
  decodeExcel,
  encodeExcel
} from "@/app/main/transfer/excel";
import planImport from "@/app/main/transfer/planImport";
import {
  carePet,
  getGrowth,
  localDate,
  mergeHome,
  parseHome,
  recordUse,
  usageProgress
} from "@/modules/pets/domain";
import {
  defaultSettings
} from "@/settings/schema";

import petAvatar from "./helpers/petAvatar.mjs";
import {
  BrowserWindow,
  data,
  ipcMain,
  writeData
} from "./helpers/petDesktop.mjs";

const fake = new URL("helpers/petDesktop.mjs", import.meta.url).href;

const hooks = registerHooks({
  resolve(id, context, next) {
    return id === "@/platform/storage" || id === "electron" ? {
      shortCircuit: true,
      url: fake
    } : next(id, context);
  }
});

const {
  createUsageRecorder
} = await import("@/modules/pets/growth");

const {
  registerNotes
} = await import("@/modules/notes/main");

const {
  default: registerHome
} = await import("@/modules/pets/main/registerHome");

hooks.deregister();
const saturday = new Date(2026, 11, 19, 23, 59, 59).getTime();

const sunday = saturday + 1000;

test("周六使用一次，周日零点清零；同日重启和回拨不重复发放", () => {
  const pet = parseHome(null, saturday).cat;

  const first = recordUse({
    days: []
  }, saturday);

  assert.equal(usageProgress(pet, first, saturday).count, 1);
  assert.equal(usageProgress(pet, first, sunday).count, 0);
  const next = recordUse(first, sunday);

  assert.equal(usageProgress(pet, next, sunday).hours, 0);
  const earned = recordUse(structuredClone(next), sunday);

  assert.deepEqual(earned, {
    days: [
      "2026-12-20"
    ]
  });
  assert.equal(recordUse(earned, sunday), earned);
  assert.equal(usageProgress(pet, earned, sunday).hours, 6);
  const rollback = recordUse(earned, saturday);

  assert.equal(recordUse(rollback, sunday), rollback);
});
test("第 90 天第二次使用时同时达到成长值和天数要求，猫狗共享日期但经验独立", () => {
  const {
    cat, dog
  } = parseHome(null, saturday);

  cat.xp = 152;
  dog.xp = 160;
  const days = Array.from({
    length: 89
  }, (_item, index) => {
    return localDate(new Date(2026, 11, 19 - index, 12).getTime());
  });

  const first = recordUse({
    days
  }, sunday);

  const second = recordUse(first, sunday);

  assert.equal(getGrowth(dog, first).stage, 1);
  assert.equal(getGrowth(cat, second).stage, 1);
  assert.equal(usageProgress(cat, second, sunday).hint, "还差 8 点成长值");
  assert.equal(usageProgress(dog, first, sunday).hint, "今天再使用 1 次，布丁就成年啦");
  const fed = carePet(cat, "feed", sunday);

  assert.equal(getGrowth(fed, second).stage, 2);
  assert.equal(getGrowth(dog, second).stage, 2);
  assert.equal(usageProgress(fed, second, sunday).hours, 540);
});
test("拒绝旧档和缺少日期记录的存档，两种成长条件都需实际达标", () => {
  const home = parseHome(null, saturday);

  home.dog.xp = 160;
  assert.throws(() => {
    parseHome({
      cat: home.cat,
      dog: home.dog
    }, sunday);
  }, /存档/u);

  for (const version of [
    1,
    3,
    "2"
  ]) {
    assert.throws(() => {
      parseHome({
        ...home,
        version
      }, sunday);
    }, /存档/u);
  }

  assert.throws(() => {
    parseHome({
      ...home,
      usage: undefined
    }, sunday);
  }, /达标日期/u);
  assert.equal(getGrowth(parseHome(home, sunday).dog, home.usage).stage, 1);
  assert.throws(() => {
    parseHome({
      ...home,
      usage: {
        days: [
          "2026-02-29"
        ]
      }
    }, sunday);
  }, /达标日期/u);
  assert.throws(() => {
    parseHome({
      ...home,
      usage: {
        days: [],
        pending: {
          date: "2026-01-01",
          count: 2
        }
      }
    }, sunday);
  }, /使用次数/u);
});
test("Excel 反复导入按日期去重，今日次数不累加，同时保留较高成长值和卡通外观", async () => {
  const base = {
    settings: defaultSettings(false),
    calendar: [],
    tasks: [],
    notes: [],
    pets: parseHome(null, saturday)
  };

  const file = structuredClone(base);

  base.pets.usage.days = [
    "2026-12-18",
    "2026-12-19"
  ];
  base.pets.cat.xp = 145;
  file.pets.cat.avatar = petAvatar("cat", {
    pattern: "patch"
  });
  file.pets.usage.days = [
    "2026-12-19",
    "2026-12-20"
  ];
  const incoming = await decodeExcel(await encodeExcel(file));

  const result = planImport(base, incoming, "DeskHub.xlsx", false).next;

  assert.equal(result.pets.cat.xp, 145);
  assert.deepEqual(result.pets.cat.avatar, file.pets.cat.avatar);
  assert.deepEqual(result.pets.usage.days, [
    "2026-12-18",
    "2026-12-19",
    "2026-12-20"
  ]);
  assert.deepEqual(planImport(result, incoming, "DeskHub.xlsx", false).next, result);
  const once = {
    ...base.pets,
    usage: recordUse(base.pets.usage, sunday)
  };

  assert.deepEqual(mergeHome(once, once, sunday), once);
});
test("工具关闭、尚未领养或存档写入失败时不计次，重新启用后不补记", t => {
  t.mock.method(Date, "now", () => {
    return saturday;
  });
  let enabled = true;

  const record = createUsageRecorder(() => {
    return enabled;
  }, home => {
    writeData("pets", home);
  });

  data.pets = null;
  record();
  assert.equal(data.pets, null);
  data.pets = parseHome(null, saturday);
  enabled = false;
  record();
  assert.deepEqual(data.pets.usage, {
    days: []
  });
  enabled = true;
  record();
  const error = t.mock.method(console, "error", () => {

    // 写入失败只影响宠物数据，业务本身仍然成功。
  });

  data.readOnly = true;
  record();
  assert.equal(error.mock.callCount(), 1);
  assert.equal(data.pets.usage.pending.count, 1);
  data.readOnly = false;
  record();
  assert.deepEqual(data.pets.usage, {
    days: [
      "2026-12-19"
    ]
  });
});
test("同一轮便签编辑多次保存只计一次，换色和保存失败不计，重新聚焦可再次编辑", t => {
  ipcMain.on = t.mock.fn();
  const main = new BrowserWindow({});

  const note = new BrowserWindow({});

  const edited = t.mock.fn();

  registerNotes({
    main,
    create: () => {
      return note;
    },
    onEdited: edited
  });
  data.notes = [];
  ipcMain["notes:open"]({
    sender: main.webContents
  });

  const edit = patch => {
    ipcMain["notes:update"]({
      sender: note.webContents
    }, {
      ...data.notes[0],
      ...patch
    });
  };

  edit({
    tone: 2
  });
  assert.equal(edited.mock.callCount(), 0);
  edit({
    text: "待"
  });
  edit({
    text: "待办"
  });
  assert.equal(edited.mock.callCount(), 1);
  note.emit("focus");
  data.readOnly = true;
  assert.throws(() => {
    edit({
      text: "更新"
    });
  }, /写入失败/u);
  assert.equal(edited.mock.callCount(), 1);
  data.readOnly = false;
  edit({
    text: "更新"
  });
  assert.equal(edited.mock.callCount(), 2);
});
test("新旧偏好均不计次，喂食和达标同一次提交，失败重试不重复升级", t => {
  t.mock.method(Date, "now", () => {
    return sunday;
  });
  const main = new BrowserWindow({});

  const saved = t.mock.fn(home => {
    writeData("pets", home);
  });

  registerHome(main, () => {
    return undefined;
  }, () => {
    return true;
  }, saved);
  data.pets = parseHome(null, saturday);
  data.pets.cat.xp = 152;
  data.pets.usage.days = Array.from({
    length: 89
  }, (_item, index) => {
    return localDate(new Date(2026, 11, 19 - index, 12).getTime());
  });

  const act = (action, name) => {
    return ipcMain["pets:update"]({
      sender: main.webContents
    }, "cat", action, name);
  };

  act("rename", "小黑");
  act("interaction");
  act("fixed");
  act("toggle");
  act("retry");
  assert.equal(data.pets.usage.pending, undefined);
  const use = createUsageRecorder(() => {
    return true;
  }, saved);

  use();
  assert.equal(data.pets.usage.pending.count, 1);
  data.readOnly = true;
  assert.throws(() => {
    act("feed");
  }, /写入失败/u);
  assert.equal(data.pets.usage.pending.count, 1);
  assert.equal(data.pets.cat.xp, 152);
  data.readOnly = false;
  saved.mock.resetCalls();
  const result = act("feed");

  assert.equal(saved.mock.callCount(), 1);
  assert.equal(getGrowth(result.cat, result.usage).stage, 2);
  assert.equal(result.usage.days.length, 90);
  assert.equal(result.cat.xp, 160);
  assert.equal(result.dog.xp, 0);
  assert.deepEqual(data.pets, result);
});
