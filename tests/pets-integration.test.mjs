/**
 * 检查共用外观的集成边界、参数校验及旧档迁移。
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
import prepareSelection from "@/modules/pets/main/prepareSelection";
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
    const draft = structuredClone(selection);

    draft.configs.legacy = {
      version: 1,
      parameters: {}
    };
    assert.deepEqual(prepareSelection(draft), selection);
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

test("旧存档只恢复已有的卡通配置，缺少卡通配置时使用默认外观，保留养成状态", () => {
  const original = parseHome(null, 123);

  const cat = petAvatar("cat", {
    seed: 99,
    paws: ""
  });

  const legacy = {
    active: "legacy",
    configs: {
      legacy: {
        version: 1,
        parameters: {}
      }
    }
  };

  original.cat.avatar = {
    ...legacy,
    configs: {
      ...legacy.configs,
      ...cat.configs
    }
  };
  original.dog.avatar = legacy;
  original.dog.roaming = true;
  original.dog.xp = 86;
  const restored = parseHome(original, 123);

  assert.deepEqual(restored.cat.avatar, cat);
  assert.equal(restored.dog.avatar, undefined);
  assert.equal(restored.dog.roaming, true);
  assert.equal(restored.dog.xp, 86);
  assert.equal(original.cat.avatar.active, "legacy");
  assert.deepEqual(parseHome(restored, 123), restored);
});

test("版本转换由模块提供，不改写原存档，转换后必须再次校验", () => {
  const schema = {
    version: 2,
    valid: value => {
      return Number.isSafeInteger(value);
    },
    migrate: (version, value) => {
      return (version === 1 ? Number(value) : undefined);
    }
  };

  const saved = Object.freeze({
    version: 1,
    parameters: "32"
  });

  assert.deepEqual(resolveConfig(schema, saved), {
    version: 2,
    parameters: 32
  });
  assert.equal(resolveConfig(schema, {
    version: 1,
    parameters: "bad"
  }), undefined);
  assert.equal(resolveConfig(schema, {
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
