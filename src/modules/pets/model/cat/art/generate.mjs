/** 将三阶段原画和 ImageGen 补绘的部件打包为独立的透明网格图集。 */
import sharp from "sharp";
import {
  format
} from "prettier";

import {
  mkdir,
  writeFile
} from "node:fs/promises";
import {
  join
} from "node:path";
import {
  fileURLToPath
} from "node:url";

import pixels from "./pixels.mjs";
import dye from "./dye.mjs";
import layers from "./layers.mjs";
import face from "./face.mjs";
import body from "./body.mjs";
import details from "./details.mjs";
import pack from "./pack.mjs";
import joints from "./joints.mjs";
import expressions from "./expressions.mjs";

const root = fileURLToPath(new URL("../assets/", import.meta.url));

const assets = join(root, "props");

const props = await pixels(join(assets, "props.webp"));

const features = await pixels(join(assets, "expressions.webp"));

const size = 2048;

/**
 * 生成一个阶段的图集和关节清单，保留独立源图并支持导出透明部件。
 * @param name 原画文件名。
 * @param stage 成长阶段。
 * @returns {Promise<void>} 图集写入完成。
 */
async function generate(name, stage) {
  const entries = [];

  const folder = join(root, name, "atlas");

  const source = await pixels(join(root, name, "original", "body.webp"), stage === 1 ? 68 : 7);

  const art = await pixels(join(root, name, "original", "art.webp"));

  /**
   * 登记独立贴图及组装范围。
   * @param id 层标识。
   * @param image 带透明度的源图。
   * @param scale 相对原画的贴图采样比例。
   * @param box 局部网格范围。
   * @returns {void} 无返回值。
   */
  function add(id, image, scale, box = [
    0,
    0,
    1,
    1
  ]) {
    if ((/^(?:body|tail|arm|thigh|resting|face|ear[01]|brow[01]|(?:upperLid|lowerLid)[01]|soft|back|belly)$/u).test(id)) {
      entries.push(dye(image.clone()).then(async dyeImage => {
        const {
          data, info
        } = await dyeImage.png().toBuffer({
          resolveWithObject: true
        });

        return {
          id: `${id}Dye`,
          data,
          box,
          width: info.width * scale * .75,
          height: info.height * scale * .75
        };
      }));
    }

    entries.push(image.png().toBuffer({
      resolveWithObject: true
    }).then(({
      data, info
    }) => {
      return {
        id,
        data,
        box,
        width: info.width * scale,
        height: info.height * scale
      };
    }));
  }

  body(stage, source, props, add);
  joints(stage, source, add);
  details(add);
  expressions(features, add);
  await face(stage, art, add);
  const ordered = pack(await Promise.all(entries), size);

  const exports = process.env.CAT_LAYER_DIR && join(process.env.CAT_LAYER_DIR, name);

  await Promise.all([
    "atlas",
    "layers",
    "masks"
  ].map(dir => {
    return mkdir(join(root, name, dir), {
      recursive: true
    });
  }));

  if (exports) {
    await mkdir(exports, {
      recursive: true
    });
  }

  const sprites = await Promise.all(ordered.map(async ({
    id, data, frame
  }) => {
    const [
      left,
      top,
      w,
      h
    ] = frame;

    if (exports) {
      await writeFile(join(exports, `${id}.png`), data);
    }

    const dir = (/(?:Dye|Ink|^shade|^spots|^patch)$/u).test(id) ? "masks" : "layers";

    await sharp(data).webp({
      lossless: true,
      effort: 2
    }).toFile(join(root, name, dir, `${id}.webp`));
    const input = await sharp(data).resize(w, h, {
      fit: "fill"
    }).png().toBuffer();

    return {
      input,
      left,
      top
    };
  }));

  const graph = layers(new Map(ordered.map(item => {
    return [
      item.id,
      item
    ];
  })));

  await sharp({
    create: {
      width: size,
      height: size,
      channels: 4,
      background: "#00000000"
    }
  }).composite(sprites).webp({
    quality: 96,
    alphaQuality: 100,
    effort: 5
  }).toFile(join(folder, "texture.webp"));
  await writeFile(join(folder, "atlas.json"), await format(JSON.stringify({
    kind: "cat",
    stage,
    size,
    layers: graph
  }), {
    parser: "json",
    printWidth: 120
  }));
  console.info(name, graph.length, "层");
}

await Promise.all([
  "kitten",
  "junior",
  "adult"
].map((name, stage) => {
  return generate(name, stage);
}));
