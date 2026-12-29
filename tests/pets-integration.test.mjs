/** 检查形象接入边界、配置迁移及异步草稿隔离。 */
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

import petStats from "@/modules/pets/domain/petStats";
import registry from "@/modules/pets/integration/registry";
import resolveConfig from "@/modules/pets/integration/resolveConfig";
import prepareSelection from "@/modules/pets/main/prepareSelection";
import stageImage from "@/modules/pets/image/generation/stageImage";

test("只展示卡通 2D，图片和 3D 旧档也使用同一外观入口", () => {
  assert.deepEqual(registry.visibleIds, [
    "procedural2d"
  ]);
  assert.equal(registry.visibleId(), "procedural2d");

  for (const active of [
    "image",
    "model3d",
    "procedural2d"
  ]) {
    assert.ok(registry.has(active));
    assert.equal(registry.visibleId(active), "procedural2d");
  }
});

test("三类形象的默认配置分别通过校验，拒绝非法类型和未来版本", async () => {
  assert.ok(registry.has(registry.defaultId));
  assert.equal(registry.has("constructor"), false);
  const requests = registry.ids.map(async active => {
    const schema = registry.configs[active];

    const config = {
      version: schema.version,
      parameters: schema.defaults("cat")
    };

    const selection = {
      active,
      configs: {
        [active]: config
      }
    };

    assert.notEqual(schema.defaults("cat"), config.parameters);
    assert.deepEqual(await prepareSelection(selection, {}), selection);
    assert.ok(schema.valid(schema.defaults("dog")));
    config.version++;
    await assert.rejects(prepareSelection(selection, {}));
    config.version--;
    config.parameters = {};
    await assert.rejects(prepareSelection(selection, {}));
  });

  await Promise.all(requests);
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

test("保存另一形象仍提交图片草稿，提交失败不返回新档案，未知版本原样保留", async () => {
  const configs = Object.fromEntries(registry.ids.map(id => {
    const schema = registry.configs[id];

    return [
      id,
      {
        version: schema.version,
        parameters: schema.defaults("dog")
      }
    ];
  }));

  const draft = {
    active: "model3d",
    configs
  };

  const commits = {
    image: async () => {
      throw new Error("资源写入失败");
    }
  };

  await assert.rejects(prepareSelection(draft, commits), /资源写入失败/u);
  configs.image.version++;
  assert.deepEqual(await prepareSelection(draft, commits), draft);
});

test("切换形象后释放迟到的上传结果，不覆盖新草稿", async () => {
  const task = new AbortController();

  const discarded = [];

  const api = {
    stage: () => {
      task.abort();

      return "late";
    },
    discard: id => {
      discarded.push(id);
    }
  };

  assert.equal(await stageImage(new File([
    "data"
  ], "pet.png"), task.signal, api), undefined);
  assert.deepEqual(discarded, [
    "late"
  ]);
});

test("形象禁止互相导入，公共层不引用实现，集成层只引用公开入口", () => {
  const root = resolve("src/modules/pets");

  const owner = file => {
    const [
      id
    ] = file.split("/");

    return registry.has(id) ? id : undefined;
  };

  const files = readdirSync(root, {
    recursive: true
  });

  for (const local of files) {
    const file = local.replaceAll("\\", "/");

    if (!(/\.tsx?$/u).test(file)) {
      continue;
    }

    const source = readFileSync(resolve(root, file), "utf8");

    const current = owner(file);

    const imports = ts.preProcessFile(source, true, true).importedFiles;

    for (const {
      fileName
    } of imports) {
      const target = fileName.startsWith("@/") ? resolve("src", fileName.slice(2)) : resolve(root, dirname(file), fileName);

      const path = relative(root, target).replaceAll("\\", "/");

      const other = owner(path);

      const note = `${file} → ${path}`;

      if (current) {
        assert.ok(!other || other === current, note);
        assert.doesNotMatch(path, /^(?:garden|desktop|domain|reminders|settings|main|integration)\//u, note);
      } else if (other) {
        assert.ok(file.startsWith("integration/") || file.startsWith("main/"), note);
        assert.ok([
          other,
          `${other}/config`,
          `${other}/main`
        ].includes(path), note);
      }
    }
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
