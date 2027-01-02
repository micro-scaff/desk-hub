/* eslint-disable no-await-in-loop -- 逐项读写工作簿，限制内存占用并按顺序验证存档。 */
/**
 * 在临时目录验证宠物档案隔离及同版 Excel 导入导出，并模拟 Windows 目录冲突。
 */
import assert from "node:assert/strict";
import fs from "node:fs";
import {
  registerHooks,
  syncBuiltinESMExports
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
  readHome, writeHome
} = await import("@/modules/pets/services/storage");

const {
  default: readSnapshot
} = await import("@/app/main/transfer/readSnapshot");

const {
  default: windowsPath
} = await import("../src/platform/storage/pathFor.ts?windows");

const {
  default: windowsHome
} = await import("../src/modules/pets/services/storage/path.ts?windows");

loader.deregister();

/**
 * 在独立临时目录模拟宿主与宠物共用的用户目录。
 * @param t Node 测试上下文，结束时清理临时文件。
 * @returns 用户根目录以及新旧三份存档的位置。
 */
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

  const previous = join(root, "resources", "pets", "data.json");

  const file = join(root, "resources", "pets", "v2", "home.json");

  fs.mkdirSync(dirname(old), {
    recursive: true
  });

  return {
    root,
    old,
    previous,
    file
  };
}

test("Windows 使用本机分隔符，普通工具和设置位置不变", () => {
  const root = String.raw `C:\Users\小李\AppData\Roaming\Desk Hub`;

  app.getPath = () => {
    return root;
  };

  assert.equal(windowsPath("pets"), root + String.raw `\resources\pets\v2\home.json`);
  assert.equal(windowsHome(), windowsPath("pets"));
  assert.equal(windowsPath("notes"), root + String.raw `\modules\notes\data.json`);
  assert.equal(windowsPath("settings"), root + String.raw `\settings.json`);
});
test("新版只读取独立档案，两个旧位置及其他文件按原始字节保留", t => {
  const {
    root, old, previous, file
  } = setup(t);

  const home = parseHome(null, 123);

  const text = JSON.stringify({
    cat: {
      ...home.cat,
      name: "旧宠物",
      xp: 160,
      roaming: true
    },
    dog: home.dog
  }, null, 2);

  const backup = join(dirname(previous), "备份", "data.json");

  assert.equal(pathFor("pets"), file);
  assert.equal(readData("pets"), null);
  assert.equal(fs.existsSync(file), false);
  fs.mkdirSync(dirname(backup), {
    recursive: true
  });
  fs.writeFileSync(backup, "original");
  fs.writeFileSync(old, text);
  assert.equal(readData("pets"), null);
  fs.writeFileSync(previous, text);
  assert.equal(readData("pets"), null);
  assert.equal(readHome(), null);
  assert.equal(fs.existsSync(file), false);
  assert.deepEqual(parseHome(readData("pets"), 123), home);
  home.cat.name = "新档";
  writeData("pets", home);
  assert.deepEqual(readData("pets"), home);
  assert.deepEqual(readHome(), home);
  home.dog.name = "新名字";
  writeHome(home);
  assert.deepEqual(readData("pets"), home);
  assert.equal(JSON.parse(fs.readFileSync(file, "utf8")).version, 2);
  assert.equal(fs.readFileSync(old, "utf8"), text);
  assert.equal(fs.readFileSync(previous, "utf8"), text);
  assert.equal(fs.readFileSync(backup, "utf8"), "original");
  assert.equal(pathFor("tasks"), join(root, "modules", "tasks", "data.json"));
});

test("损坏的旧档不阻止新建，当前目录冲突、空文件和损坏档案均不回退、不改写", t => {
  const {
    old, previous, file
  } = setup(t);

  fs.writeFileSync(old, "null");
  fs.mkdirSync(dirname(previous), {
    recursive: true
  });
  fs.writeFileSync(previous, "{");
  assert.equal(readData("pets"), null);
  assert.equal(fs.existsSync(file), false);
  const text = JSON.stringify(parseHome(null, 123));

  fs.writeFileSync(old, text);
  fs.writeFileSync(dirname(file), "blocked");
  assert.throws(readHome, /无法读取/u);
  assert.throws(() => {
    return readData("pets");
  }, /无法读取/u);
  assert.equal(fs.readFileSync(old, "utf8"), text);
  fs.unlinkSync(dirname(file));
  fs.mkdirSync(dirname(file));

  for (const content of [
    "{",
    "null",
    ""
  ]) {
    fs.writeFileSync(file, content);
    assert.throws(readHome, /无法读取/u);
    assert.throws(() => {
      return readData("pets");
    }, /无法读取/u);
    assert.equal(fs.readFileSync(file, "utf8"), content);
  }

  assert.equal(fs.readFileSync(previous, "utf8"), "{");
  assert.equal(fs.readFileSync(old, "utf8"), text);
});

/**
 * 模拟 Windows 访问普通文件下的路径时返回 ENOENT，保留对占位文件本身的真实检查。
 * @param t Node 测试上下文，用于恢复文件系统方法。
 * @param blocked 占用目录位置的普通文件路径。
 * @param file 当前宠物档案路径。
 * @returns {void} 无返回值。
 */
function simulateWindowsConflict(t, blocked, file) {
  const missing = join(dirname(blocked), "不存在");

  const parent = dirname(file);

  for (const method of [
    "readFileSync",
    "statSync"
  ]) {
    const inspect = fs[method];

    t.mock.method(fs, method, (path, ...args) => {
      const child = path === file || (path === parent && parent !== blocked);

      return inspect(child ? missing : path, ...args);
    });
  }

  syncBuiltinESMExports();
  t.after(() => {
    t.mock.restoreAll();
    syncBuiltinESMExports();
  });
}

for (const folder of [
  "v2",
  "pets"
]) {
  test(`Windows 将 ${folder} 目录冲突报为 ENOENT 时，两个读取入口均拒绝新建档案`, t => {
    const {
      previous, file
    } = setup(t);

    const blocked = dirname(folder === "v2" ? file : previous);

    fs.mkdirSync(dirname(blocked), {
      recursive: true
    });
    fs.writeFileSync(blocked, "blocked");

    simulateWindowsConflict(t, blocked, file);
    assert.throws(readHome, /无法读取/u);
    assert.throws(() => {
      return readData("pets");
    }, /无法读取/u);
    assert.equal(fs.readFileSync(blocked, "utf8"), "blocked");
  });
}

test("宠物独立写入服务在首次使用时创建目录，替换失败仅清理本次临时文件", t => {
  const {
    file
  } = setup(t);

  const home = parseHome(null, 123);

  writeHome(home);
  assert.deepEqual(readData("pets"), home);
  assert.deepEqual(fs.readdirSync(dirname(file)), [
    "home.json"
  ]);
  fs.unlinkSync(file);
  fs.mkdirSync(file);
  const other = join(dirname(file), ".other.tmp");

  fs.writeFileSync(other, "保留");
  assert.throws(() => {
    writeHome(home);
  });
  assert.ok(fs.statSync(file).isDirectory());
  assert.equal(fs.readFileSync(other, "utf8"), "保留");
  const remaining = new Set(fs.readdirSync(dirname(file)));

  assert.deepEqual(remaining, new Set([
    ".other.tmp",
    "home.json"
  ]));
});

test("拒绝把旧档案复制到新位置或通过 Excel 导入，失败时保留当前文件", async t => {
  const {
    file
  } = setup(t);

  const home = parseHome(null, 123);

  writeData("pets", home);
  const settings = defaultSettings(process.platform === "darwin");

  const saved = readSnapshot(settings);

  for (const version of [
    1,
    3
  ]) {
    const old = {
      ...home,
      version
    };

    const workbook = await encodeExcel({
      ...saved,
      pets: old
    });

    await assert.rejects(decodeExcel(workbook), /宠物数据格式/u);
    assert.deepEqual(readData("pets"), home);
  }

  const text = JSON.stringify({
    cat: home.cat,
    dog: home.dog,
    usage: home.usage
  });

  fs.writeFileSync(file, text);
  assert.throws(() => {
    readSnapshot(settings);
  }, /宠物数据格式/u);
  assert.equal(fs.readFileSync(file, "utf8"), text);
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
  fs.writeFileSync(old, "保留旧档");
  writeData("pets", home);
  const snapshot = readSnapshot(defaultSettings(process.platform === "darwin"));

  // 当前档案从第三个物种起隔一只开启漫游，只有原先开启的前两只保留名额。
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
    assert.equal(fs.readFileSync(old, "utf8"), "保留旧档");
    assert.equal(planImport(plan.next, incoming, "再次导入.xlsx", !mac).preview.items.find(item => {
      return item.key === "pets";
    }).updated, 0);
  }
});
