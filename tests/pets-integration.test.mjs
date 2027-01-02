/**
 * 检查宠物模块的源码边界、渲染降级、参数校验和存档版本隔离。
 */
import ts from "typescript";

import assert from "node:assert/strict";
import test from "node:test";
import {
  globSync,
  readdirSync,
  readFileSync
} from "node:fs";
import {
  isBuiltin
} from "node:module";
import {
  dirname,
  relative,
  resolve
} from "node:path";

import parseHome from "@/modules/pets/domain/home/parseHome";
import petStats from "@/modules/pets/domain/care/petStats";
import resolveConfig from "@/modules/pets/config/resolveConfig";
import prepareSelection from "@/modules/pets/config/prepareSelection";
import schema from "@/modules/pets/species/config";
import bridge from "@/modules/pets/ipc/bridge";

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

/**
 * 同时检查渲染进程源码与独立执行的 Node 制图入口。
 * @param inspect 接收文件名、源码和原始导入路径的检查函数。
 * @returns {void} 无返回值。
 */
function inspectSources(inspect) {
  const root = resolve("src/modules/pets");

  const files = readdirSync(root, {
    recursive: true
  });

  for (const local of files) {
    const file = local.replaceAll("\\", "/");

    if (!(/\.(?:tsx?|mts|cts)$/u).test(file)) {
      continue;
    }

    const source = readFileSync(resolve(root, file), "utf8");

    const imports = ts.preProcessFile(source, true, true).importedFiles.map(({
      fileName
    }) => {
      return fileName;
    });

    inspect(file, source, imports);
  }
}

test("宠物源码只引用模块内部相对路径、Node 内置模块和自身声明的依赖", () => {
  const root = resolve("src/modules/pets");

  const manifest = JSON.parse(readFileSync(resolve(root, "package.json"), "utf8"));

  const packages = new Set(Object.keys({
    ...manifest.dependencies,
    ...manifest.devDependencies
  }));

  assert.deepEqual(globSync("{src/modules/pets,scripts}/**/*.{js,jsx,cjs,mjs}"), []);
  inspectSources((file, source, imports) => {
    assert.doesNotMatch(source, /\bdeskHub\b|process\.cwd\(|\bsrc\/modules\/pets\//u, file);

    for (const name of imports) {
      if (name.startsWith(".")) {
        const path = relative(root, resolve(root, dirname(file), name));

        assert.doesNotMatch(path, /^\.\.(?:[\\/]|$)/u, `${file} 越界导入 ${name}`);
      } else {
        const id = name.split("/").slice(0, name.startsWith("@") ? 2 : 1).join("/");

        assert.ok(isBuiltin(name) || packages.has(id), `${file} 引用了未声明的依赖 ${name}`);
      }
    }
  });
});

test("渲染进程可注入和解除宠物接口，无需宿主的窗口全局对象", () => {
  const api = {
    read: () => {
      return parseHome(null, 123);
    }
  };

  bridge.connect(api);
  assert.equal(bridge.pets, api);
  assert.equal(bridge.pets.read().version, 2);
  bridge.connect(undefined);
  assert.throws(() => {
    return bridge.pets;
  }, /bridge\.connect/u);
});

test("宠物渲染入口统一降级，离线制图只复用二维网格光栅化", () => {
  const fallbacks = new Set();

  const offline = /^(?:scripts\/|model\/[^/]+\/art\/)/u;

  const root = resolve("src/modules/pets");

  const canvas = "renderer/canvas2d";

  inspectSources((file, source, imports) => {
    const drawing = file.startsWith(`${canvas}/`);

    const avatar = file.startsWith("renderer/avatar/");

    if (!drawing) {
      assert.doesNotMatch(source, /CanvasRenderingContext2D|Path2D|getContext\(\s*["']2d["']/u, file);
    }

    if (drawing || avatar) {
      assert.doesNotMatch(source, /pets:/u, file);
    }

    for (const path of imports) {
      const target = relative(root, resolve(root, dirname(file), path)).replaceAll("\\", "/");

      if (!offline.test(file)) {

        // 动作可以读取物种的关节标注，运行时不能打包生成器或 Sharp。
        assert.notEqual(path, "sharp", file);

        if (offline.test(target)) {
          assert.match(target, /^model\/[^/]+\/art\/.+\.json$/u, file);
        }
      }

      if (drawing || avatar) {
        assert.ok(!path.startsWith(".") || target.startsWith("renderer/avatar/")
          || (drawing && target.startsWith(`${canvas}/`)), file);

        continue;
      }

      if (target !== canvas && !target.startsWith(`${canvas}/`)) {
        continue;
      }

      if (offline.test(file)) {
        assert.equal(file, "scripts/art/preview/preview.ts");
        assert.equal(target, "renderer/canvas2d/mesh/raster");

        continue;
      }

      assert.equal(file, "renderer/components/AvatarHost.tsx");
      assert.equal(target, canvas);
      fallbacks.add(file);
    }
  });
  assert.equal(fallbacks.size, 1);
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
