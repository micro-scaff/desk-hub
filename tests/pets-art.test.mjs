/** 检查宠物定义、图集及庭院展示资源的完整性。 */
import sharp from "sharp";

import assert from "node:assert/strict";
import {
  execFileSync
} from "node:child_process";
import {
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync
} from "node:fs";
import {
  tmpdir
} from "node:os";
import {
  join,
  resolve
} from "node:path";
import test from "node:test";

import catalog from "@/modules/pets/species/catalog";
import preset from "@/modules/pets/species/preset";
import petRules from "@/modules/pets/config/petRules";
import valid from "@/modules/pets/renderer/avatar/config/valid";
import kinds from "@/modules/pets/species/kinds";
import prepare from "@/modules/pets/scripts/prepare";

import artPlugin from "../src/modules/pets/scripts/artPlugin.mts";
import cleanup from "./pets/cleanup.ts";

test("制图命令先校验全部物种，再按图鉴顺序调用独立的 TypeScript 入口", () => {
  const entries = [];

  assert.throws(() => {
    prepare([
      "dog",
      "unknown"
    ], assert.fail);
  }, /未知宠物 unknown/u);

  prepare([
    "dog",
    "cat",
    "dog"
  ], entry => {
    assert.ok(existsSync(entry));
    entries.push(entry);
  });
  assert.deepEqual(entries, [
    resolve("src/modules/pets/model/cat/art/generate.ts"),
    resolve("src/modules/pets/model/dog/art/generate.ts")
  ]);
});

test("独立制图命令和物种子进程都能在模块外启动，不依赖宿主路径和测试加载器", t => {
  const root = mkdtempSync(join(tmpdir(), "宠物 制图#"));

  t.after(() => {
    rmSync(root, {
      force: true,
      recursive: true
    });
  });

  // 只保留调度脚本和最小图鉴，子进程读取相对导入即可确认路径解析是否生效。
  const petsDir = "src/modules/pets";

  cpSync(join(petsDir, "package.json"), join(root, "package.json"));
  cpSync(join(petsDir, "scripts"), join(root, "scripts"), {
    recursive: true
  });
  mkdirSync(join(root, "species"));
  cpSync(join(petsDir, "species/kinds.ts"), join(root, "species/kinds.ts"));
  writeFileSync(join(root, "species/catalog.ts"), "export default { dog: { skeleton: \"dog\", atlasStages: [\"young\"] } };");

  const art = join(root, "model/dog/art");

  mkdirSync(art, {
    recursive: true
  });
  writeFileSync(join(art, "generate.ts"), "import kinds from \"../../../species/kinds\";\nconsole.info(kinds[0]);");

  const output = execFileSync(process.execPath, [
    join(root, "scripts/generate.ts")
  ], {
    cwd: tmpdir(),
    encoding: "utf8"
  });

  assert.match(output, /^dog$/mu);
});

test("构建前检查全部资源，热更新只重建原稿对应的物种，忽略制图产物", () => {
  const requests = [];

  const plugin = artPlugin(id => {
    requests.push(id);
  });

  const root = resolve("src/modules/pets/model").replaceAll("\\", "/");

  plugin.buildStart();
  plugin.configureServer({
    watcher: {
      add: dir => {
        assert.equal(dir, root);
      }
    }
  });

  for (const file of [
    `${root}/dog/art/actions.png`,
    `${root}/red-panda/assets/young/original/source.png`,
    `${root}/rabbit/art/landmarks.json`.replaceAll("/", "\\"),
    `${root}/dog/assets/adult/atlas/texture.webp`,
    `${root}/dog/assets/adult/atlas/atlas.json`,
    `${root}/dog/assets/adult/original/art.webp`,
    `${root}-backup/dog/art/actions.png`
  ]) {
    plugin.handleHotUpdate({
      file
    });
  }

  assert.deepEqual(requests, [
    undefined,
    "dog",
    "red-panda",
    "rabbit"
  ]);
});

test("图鉴顺序、默认档案、动作节奏与头像范围均由同一份定义提供", () => {
  assert.deepEqual(kinds, Object.keys(catalog));

  for (const id of kinds) {
    assert.match(id, /^[a-z]+(?:-[a-z]+)*$/u);
    const pet = catalog[id];

    const {
      x, y, width
    } = pet.portrait;

    const {
      stride, period, tempo, transitionRate = 1, rates = {}
    } = pet.motion;

    assert.ok(petRules.names[id].trim(), id);

    const values = Object.values(petRules.initial[id]);

    for (const value of values) {
      assert.ok(Number.isSafeInteger(value) && value >= petRules.stats.min && value <= petRules.stats.max, id);
    }

    assert.ok([
      petRules.roamingSpeed[id],
      stride,
      period,
      tempo,
      transitionRate,
      ...Object.values(rates)
    ].every(value => {
      return Number.isFinite(value) && value > 0;
    }), id);
    assert.ok(width > 0 && Math.min(x, y, 256 - x, 256 - y) >= width / 2, id);
    const coat = preset(id);

    assert.deepEqual(coat, pet.palette[pet.defaultPalette]);
    assert.notEqual(coat, pet.palette[pet.defaultPalette]);
  }
});

test("每种宠物都有四套独立可保存的配色和中英双语动作名称", () => {
  for (const kind of kinds) {
    const palettes = Array.from({
      length: 4
    }, (_value, i) => {
      const colors = preset(kind, i);

      assert.ok(valid(colors), `${kind} 配色 ${i}`);

      return JSON.stringify(colors);
    });

    assert.equal(new Set(palettes).size, 4, kind);
  }

  for (const language of [
    "zh-CN",
    "en-US"
  ]) {
    const labels = JSON.parse(readFileSync(`src/modules/pets/i18/${language}/index.json`, "utf8"));

    for (const kind of kinds) {
      const pet = catalog[kind];

      const keys = [
        kind
      ];

      if (kind !== "cat" && kind !== "dog") {
        keys.push(`intro_${kind}`);
      }

      if (pet.paletteLabels) {
        keys.push(...pet.paletteLabels.map(label => {
          return `avatarArt_${label}`;
        }));
      } else {
        keys.push(...pet.palette.map((_color, i) => {
          return `palette_${kind}_${i}`;
        }));
      }

      for (const name of Object.values(pet.regions)) {
        if (name) {
          keys.push(`avatarArt_${name}`);
        }
      }

      for (const key of keys) {
        assert.ok(labels[key]?.trim(), `${language} ${key}`);
      }

      for (const action of [
        "move",
        "meal",
        "game"
      ]) {
        assert.ok(labels[`${action}_${kind}`]?.trim(), `${language} ${kind} ${action}`);
      }
    }
  }
});

/**
 * 逐格检查透明度，容忍毛尖的微弱半透明像素。
 * @param pixels 提取出的透明度通道字节。
 * @param width 整幅图集的像素宽度。
 * @param size 单个正方形画格的边长。
 * @param start 当前画格在首行的起始偏移。
 * @returns 有效像素占比与轮廓到画格边缘的最小距离。
 */
function measure(pixels, width, size, start) {
  let margin = size;

  let filled = 0;

  for (let i = 0; i < size * size; i++) {
    const y = Math.floor(i / size);

    const x = i % size;

    if (pixels[start + y * width + x] < 24) {
      continue;
    }

    margin = Math.min(margin, x, y, size - 1 - x, size - 1 - y);
    filled++;
  }

  return {
    area: filled / (size * size),
    margin
  };
}

/**
 * 校验静态原画的尺寸和每格有效内容占比。
 * @param file 原画路径。
 * @param columns 等宽的画格数量。
 * @param minimum 单格最小高度，单位为像素。
 * @returns {Promise<void>} 全部画格校验完成时兑现。
 */
async function check(file, columns = 1, minimum = 480) {
  const input = sharp(file);

  const {
    width, height, hasAlpha
  } = await input.metadata();

  assert.ok(hasAlpha && height >= minimum && width === columns * height, file);

  const pixels = await input.extractChannel("alpha").raw().toBuffer();

  for (let col = 0; col < columns; col++) {
    const label = `${file} 第 ${col + 1} 格`;

    const {
      area, margin
    } = measure(pixels, width, height, col * height);

    assert.ok(area >= 0.18 && area <= 0.8, `${label} 内容缺失、太小或背景不透明`);
    assert.ok(margin >= 2, `${label} 内容贴边或串帧`);
  }
}

test("所有宠物全身预览保留透明边距，头像允许切近但必须保留透明区域", async () => {
  await Promise.all(kinds.map(async kind => {
    const pet = catalog[kind];

    await Promise.all(pet.atlasStages.map(async age => {
      const dir = `src/modules/pets/model/${kind}/assets/${age}/original`;

      await check(`${dir}/art.webp`);

      if (kind !== "cat") {
        const icon = sharp(`${dir}/avatar.webp`);

        const {
          width, height, hasAlpha
        } = await icon.metadata();

        assert.ok(hasAlpha && height === 256 && width === height, kind);
        const alpha = await icon.extractChannel("alpha").raw().toBuffer();

        const {
          area
        } = measure(alpha, width, height, 0);

        assert.ok(area > 0.5 && area < 0.93, `${kind} ${age} 头像占比 ${area}`);
      }
    }));
  }));
});

test("庭院的照顾图标保留三个独立透明区域", async () => {
  await check("src/modules/pets/assets/garden/care.webp", 3, 46);
});

test("奶糖每个成长阶段都有独立的透明原画，缩小后仍能区分轮廓", async () => {
  const outlines = await Promise.all(catalog.cat.atlasStages.map(async age => {
    const file = `src/modules/pets/model/cat/assets/${age}/original/art.webp`;

    return sharp(file).resize(69).extractChannel("alpha").raw().toBuffer();
  }));

  for (const [
    index,
    outline
  ] of outlines.entries()) {
    for (const previous of outlines.slice(0, index)) {
      const different = outline.filter((alpha, pixel) => {
        return Math.abs(alpha - previous[pixel]) > 128;
      });

      assert.ok(different.length > outline.length * 0.1);
    }
  }
});

test("清理旧模板图集时保留现用物种、未标记目录、清单错配的缓存和自定义文件", t => {
  const root = mkdtempSync(join(tmpdir(), "deskhub-art-"));

  t.after(() => {
    rmSync(root, {
      force: true,
      recursive: true
    });
  });

  for (const kind of [
    "cat",
    "dog",
    "draft",
    "custom"
  ]) {
    const dir = join(root, kind);

    mkdirSync(dir);
    writeFileSync(join(dir, "atlas.json"), JSON.stringify({
      kind: kind === "custom" ? "collage" : kind,
      size: 2048,
      layers: []
    }));

    if (kind !== "draft") {
      writeFileSync(`${dir}.sha256`, "a".repeat(64));
    }

    writeFileSync(join(dir, "notes.md"), "独立记录");
  }

  cleanup(root, new Set([
    "dog"
  ]), [
    "atlas.json"
  ]);
  assert.ok(!existsSync(join(root, "cat", "atlas.json")));
  assert.ok(!existsSync(join(root, "cat.sha256")));
  assert.equal(readFileSync(join(root, "cat", "notes.md"), "utf8"), "独立记录");

  for (const kind of [
    "dog",
    "draft",
    "custom"
  ]) {
    assert.ok(existsSync(join(root, kind, "atlas.json")), kind);
  }
});
