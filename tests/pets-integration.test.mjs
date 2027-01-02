/**
 * 检查共用外观的集成边界、参数校验及版本隔离。
 */
import ts from "typescript";

import assert from "node:assert/strict";
import test from "node:test";
import {
  readdirSync,
  readFileSync
} from "node:fs";
import {
  dirname,
  relative,
  resolve
} from "node:path";

import parseHome from "@/modules/pets/domain/parseHome";
import petStats from "@/modules/pets/domain/petStats";
import resolveConfig from "@/modules/pets/integration/resolveConfig";
import prepareSelection from "@/modules/pets/config/prepareSelection";
import schema from "@/modules/pets/species/config";

import petAvatar from "./helpers/petAvatar.mjs";

test("猫狗的 2D 外观可独立保存，只提交当前配置，拒绝非法类型和未来版本", () => {
  for (const kind of [
    "cat",
    "dog"
  ]) {
    const selection = petAvatar(kind);

    const config = selection.configs.procedural2d;

    assert.ok(schema.valid(config.parameters));
    assert.notEqual(schema.defaults(kind), schema.defaults(kind));
    assert.equal(config.version, 2);
    assert.deepEqual(prepareSelection(selection), selection);
    const draft = structuredClone(selection);

    draft.configs.legacy = {
      version: 1,
      parameters: {}
    };
    assert.throws(() => {
      prepareSelection(draft);
    }, /配置无效/u);
    assert.throws(() => {
      prepareSelection({
        ...draft,
        active: "legacy"
      });
    });
    config.version++;
    assert.throws(() => {
      prepareSelection(selection);
    });
    config.version--;
    config.parameters = {};
    assert.throws(() => {
      prepareSelection(selection);
    });
  }
});

test("默认奶糖沿用模型的橘白预设，同版外观独立保存，旧版和混合配置不会被转换", () => {
  const home = parseHome(null, 123);

  const defaults = schema.defaults("cat");

  assert.equal(defaults.base, "#ffbc70");
  assert.equal(defaults.chest, "#fff8ed");
  assert.equal(defaults.pattern, "stripes");
  assert.equal(home.cat.avatar, undefined);
  const current = petAvatar("cat", {
    seed: 99,
    paws: ""
  });

  home.cat.avatar = current;
  home.dog.roaming = true;
  home.dog.xp = 86;
  assert.deepEqual(parseHome(home, 123), home);
  const legacy = {
    active: "legacy",
    configs: {
      legacy: {
        version: 1,
        parameters: {}
      }
    }
  };

  const prior = structuredClone(current);

  prior.configs.procedural2d.version = 1;

  for (const avatar of [
    legacy,
    prior,
    {
      ...legacy,
      configs: current.configs
    },
    {
      ...current,
      configs: {
        ...current.configs,
        ...legacy.configs
      }
    }
  ]) {
    const original = structuredClone(avatar);

    assert.throws(() => {
      parseHome({
        ...home,
        cat: {
          ...home.cat,
          avatar
        }
      }, 123);
    }, /配置无效|参数无效/u);
    assert.throws(() => {
      prepareSelection(avatar);
    });
    assert.deepEqual(avatar, original);
  }
});

test("版本校验仅接受当前版本，即使旧配置可转换也不执行迁移", () => {
  const rules = {
    version: 2,
    valid: value => {
      return Number.isSafeInteger(value);
    },
    migrate: () => {
      assert.fail("禁止调用旧版转换");
    }
  };

  const saved = Object.freeze({
    version: 2,
    parameters: 32
  });

  assert.equal(resolveConfig(rules, saved), saved);
  assert.equal(resolveConfig(rules, {
    version: 1,
    parameters: 32
  }), undefined);
  assert.equal(resolveConfig(rules, {
    version: 2,
    parameters: "bad"
  }), undefined);
  assert.equal(resolveConfig(rules, {
    version: 3,
    parameters: 32
  }), undefined);
});

function inspectSources(folder, inspect) {
  const root = resolve("src", folder);

  const files = readdirSync(root, {
    recursive: true
  });

  for (const local of files) {
    const file = local.replaceAll("\\", "/");

    if (!(/\.tsx?$/u).test(file)) {
      continue;
    }

    const source = readFileSync(resolve(root, file), "utf8");

    const imports = ts.preProcessFile(source, true, true).importedFiles.map(({
      fileName
    }) => {
      if (!fileName.startsWith(".") && !fileName.startsWith("@/")) {
        return fileName;
      }

      const target = fileName.startsWith("@/") ? resolve("src", fileName.slice(2)) : resolve(root, dirname(file), fileName);

      return relative(resolve("src"), target).replaceAll("\\", "/");
    });

    inspect(file, source, imports);
  }
}

test("宠物工具只在集成层通过公开入口降级，二维绘制与外观数据不反向依赖工具", () => {
  const fallbacks = new Set();

  inspectSources("modules/pets", (file, source, imports) => {
    assert.doesNotMatch(source, /CanvasRenderingContext2D|Path2D|getContext\(\s*["']2d["']/u, file);

    for (const path of imports) {
      if (!(/^shared\/avatar2d(?:\/|$)/u).test(path)) {
        continue;
      }

      assert.match(file, /^integration\//u);
      assert.equal(path, "shared/avatar2d");
      fallbacks.add(file);
    }
  });
  assert.equal(fallbacks.size, 1);

  for (const folder of [
    "shared/avatar",
    "shared/avatar2d"
  ]) {
    inspectSources(folder, (file, source, imports) => {
      assert.doesNotMatch(source, /pets:/u, file);

      for (const path of imports) {
        assert.doesNotMatch(path, /^(?:modules|app|i18)(?:\/|$)/u, file);

        if (folder === "shared/avatar") {
          assert.doesNotMatch(path, /^shared\/avatar2d(?:\/|$)/u, file);
        }
      }
    });
  }
});

test("状态值和照顾动作一一对应，变更不修改旧档或其他宠物字段", () => {
  const pet = Object.freeze({
    ...petStats.initial.cat,
    xp: 32
  });

  const settled = petStats.change(pet, petStats.loss, -1000);

  assert.deepEqual(Object.fromEntries(petStats.fields.map(({
    key, action
  }) => {
    return [
      key,
      action
    ];
  })), {
    fullness: "feed",
    mood: "play",
    energy: "rest"
  });
  assert.equal(settled.xp, pet.xp);
  assert.ok(petStats.valid(settled));
  assert.ok(petStats.fields.every(({
    key
  }) => {
    return settled[key] === petStats.min;
  }));
});
