/* eslint-disable no-await-in-loop -- 逐项读写工作簿，限制内存占用并按顺序验证存档。 */
/**
 * 通过真实文件系统和 Excel 编解码器验证宠物档案迁移，用户目录使用独立临时路径。
 */
import assert from "node:assert/strict";
import fs from "node:fs";
import {
  registerHooks
} from "node:module";
import {
  tmpdir
} from "node:os";
import {
  dirname,
  join
} from "node:path";
import test from "node:test";

import {
  encodeExcel,
  decodeExcel
} from "@/app/main/transfer/excel";
import planImport from "@/app/main/transfer/planImport";
import replaceFiles from "@/app/main/transfer/replaceFiles";
import {
  createPet,
  mergeHome,
  parseHome
} from "@/modules/pets/domain";
import kinds from "@/modules/pets/species/kinds";
import {
  defaultSettings
} from "@/settings/schema";

import petAvatar from "./helpers/petAvatar.mjs";
import {
  app
} from "./helpers/petDesktop.mjs";

const fake = new URL("helpers/petDesktop.mjs", import.meta.url).href;

const loader = registerHooks({
  resolve(id, context, next) {
    if (id === "electron") {
      return {
        url: fake,
        shortCircuit: true
      };
    }

    if (id === "node:path" && context.parentURL?.endsWith("?windows")) {
      return next("node:path/win32", context);
    }

    return next(id, context);
  }
});

const {
  pathFor, readData, writeData
} = await import("@/platform/storage");

const {
  default: readSnapshot
} = await import("@/app/main/transfer/readSnapshot");

const {
  default: windowsPath
} = await import("../src/platform/storage/pathFor.ts?windows");

loader.deregister();

function setup(t) {
  const root = fs.mkdtempSync(join(tmpdir(), "桌面 宠物-"));

  t.after(() => {
    fs.rmSync(root, {
      recursive: true,
      force: true
    });
  });

  app.getPath = key => {
    assert.equal(key, "userData");

    return root;
  };

  const old = join(root, "modules", "pets", "data.json");

  const file = join(root, "resources", "pets", "data.json");

  fs.mkdirSync(dirname(old), {
    recursive: true
  });

  return {
    root,
    old,
    file
  };
}

test("Windows 使用本机分隔符，普通工具和设置位置不变", () => {
  const root = String.raw `C:\Users\小李\AppData\Roaming\Desk Hub`;

  app.getPath = () => {
    return root;
  };

  assert.equal(windowsPath("pets"), root + String.raw `\resources\pets\data.json`);
  assert.equal(windowsPath("notes"), root + String.raw `\modules\notes\data.json`);
  assert.equal(windowsPath("settings"), root + String.raw `\settings.json`);
});
test("旧档首次读取时移到资源目录，保留原始内容和其他文件，新档始终优先", t => {
  const {
    root, old, file
  } = setup(t);

  const home = parseHome(null, 123);

  const text = JSON.stringify(home, null, 2);

  const backup = join(dirname(file), "备份", "data.json");

  assert.equal(pathFor("pets"), file);
  assert.equal(readData("pets"), null);
  assert.equal(fs.existsSync(file), false);
  fs.mkdirSync(dirname(backup), {
    recursive: true
  });
  fs.writeFileSync(backup, "original");
  fs.writeFileSync(old, text);
  assert.deepEqual(readData("pets"), home);
  assert.equal(fs.existsSync(old), false);
  assert.equal(fs.readFileSync(file, "utf8"), text);
  fs.writeFileSync(old, text);
  home.cat.name = "新档";
  writeData("pets", home);
  assert.deepEqual(readData("pets"), home);
  assert.equal(fs.readFileSync(old, "utf8"), text);
  assert.equal(fs.readFileSync(backup, "utf8"), "original");
  assert.equal(pathFor("tasks"), join(root, "modules", "tasks", "data.json"));
});
test("损坏的旧档和目录冲突保留原文件，损坏的新档不回退到旧档", t => {
  const {
    old, file
  } = setup(t);

  fs.writeFileSync(old, "null");
  assert.throws(() => {
    return readData("pets");
  }, /无法读取/u);
  assert.equal(fs.existsSync(file), false);
  const text = JSON.stringify(parseHome(null, 123));

  fs.writeFileSync(old, text);
  fs.mkdirSync(dirname(dirname(file)));
  fs.writeFileSync(dirname(file), "blocked");
  assert.throws(() => {
    return readData("pets");
  }, /无法读取/u);
  assert.equal(fs.readFileSync(old, "utf8"), text);
  fs.unlinkSync(dirname(file));
  fs.mkdirSync(dirname(file));
  fs.writeFileSync(file, "{");
  assert.throws(() => {
    return readData("pets");
  }, /无法读取/u);
  assert.equal(fs.readFileSync(file, "utf8"), "{");
});
test("两份分别合规的档案合并后仍只启用两只，不改写输入档案", () => {
  const local = parseHome(null, 123);

  local.rabbit = {
    ...createPet("rabbit", 123),
    roaming: true,
    memory: {
      touches: 7
    }
  };
  const incoming = parseHome(null, 123);

  incoming.cat.roaming = true;
  incoming.dog.roaming = true;
  const merged = mergeHome(local, incoming, 123);

  assert.ok(merged.cat.roaming && merged.dog.roaming);
  assert.deepEqual(merged.rabbit, {
    ...local.rabbit,
    roaming: false
  });
  assert.equal(local.rabbit.roaming, true);
  assert.equal(incoming.rabbit, undefined);
  assert.deepEqual(mergeHome(merged, incoming, 123), merged);
});

test("双向跨平台 Excel 迁移限制漫游数量，保留全部宠物的成长、偏好和卡通外观", async t => {
  const {
    old, file
  } = setup(t);

  const home = parseHome(null, 123);

  home.cat.name = "奶糖,喵";
  home.frequency = "active";
  home.cat.memory = {
    touches: 12,
    games: {
      guess: 1
    },
    friends: {
      dog: 2
    },
    gifts: {
      yarn: 1,
      fish: 4
    },
    last: 1234,
    nest: {
      x: 0.23,
      y: 0.89,
      count: 2
    }
  };
  home.cat.xp = 42;
  home.cat.desktopScale = 150;
  home.cat.rightClickMove = true;
  home.cat.roamingMode = "active";
  home.cat.avatar = petAvatar("cat", {
    seed: 0,
    chest: "",
    fluffy: false
  });
  home.dog.avatar = petAvatar("dog", {
    pattern: "spots",
    intensity: 100,
    base: "#abcdef"
  });
  home.dog.energy = 23;

  for (const [
    index,
    kind
  ] of kinds.slice(2).entries()) {
    home[kind] = {
      ...createPet(kind, 123 + index),
      avatar: petAvatar(kind, {
        seed: 976 + index
      }),
      xp: 15 + index,
      desktopScale: 120 + index,
      roaming: index % 2 === 0
    };
  }

  home.usage.days = [
    "2026-09-10"
  ];
  home.reminders = {
    tasks: true,
    calendar: false,
    showTitle: false,
    rest: false,
    care: true
  };
  fs.writeFileSync(old, JSON.stringify(home));
  const snapshot = readSnapshot(defaultSettings(process.platform === "darwin"));

  // 旧档从第三个物种起隔一只开启漫游，只有原先开启的前两只保留名额。
  const expected = structuredClone(home);

  for (const kind of kinds.slice(5)) {
    expected[kind].roaming = false;
  }

  assert.deepEqual(snapshot.pets, expected);

  for (const mac of [
    true,
    false
  ]) {
    const workbook = await encodeExcel({
      ...snapshot,
      settings: defaultSettings(mac)
    });

    assert.ok(workbook instanceof Uint8Array);

    const incoming = await decodeExcel(workbook);

    assert.deepEqual(incoming.pets, expected);
    assert.ok(!JSON.stringify(incoming).includes(file));
    const target = {
      ...snapshot,
      settings: defaultSettings(!mac),
      pets: null
    };

    const plan = planImport(target, incoming, "桌宠.xlsx", !mac);

    assert.equal(plan.preview.items.find(item => {
      return item.key === "pets";
    }).added, 1);
    replaceFiles([
      {
        path: pathFor("pets"),
        content: JSON.stringify(plan.next.pets)
      }
    ]);
    const exported = await encodeExcel(readSnapshot(snapshot.settings));

    const restored = await decodeExcel(exported);

    assert.deepEqual(restored.pets, expected);
    assert.equal(fs.existsSync(old), false);
    assert.equal(planImport(plan.next, incoming, "再次导入.xlsx", !mac).preview.items.find(item => {
      return item.key === "pets";
    }).updated, 0);
  }
});
