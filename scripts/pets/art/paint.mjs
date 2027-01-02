/** 按物种装配透明原画分件，原有互动道具保留各自的投影和动画。 */
import sharp from "sharp";

import {
  join
} from "node:path";
import {
  readFile
} from "node:fs/promises";

import atlas from "./atlas.ts";
import actionTiles from "./actionTiles.mjs";
import packViews from "./packViews.mjs";
import cut from "./cut.mjs";
import tiles from "./tiles.mjs";

const side = 2048;

/**
 * 将主纹理、染色蒙版和道具装箱，留出双线性采样所需的间隔。
 * @param entries 待装箱部件。
 * @returns {void} 无返回值。
 */
function pack(entries) {
  const sorted = entries.toSorted((a, b) => {
    return b.height - a.height;
  });

  for (let scale = 1; scale > .4; scale -= .04) {
    let x = 6;

    let y = 6;

    let height = 0;

    for (const item of sorted) {
      const w = Math.max(3, Math.round(scale * item.width));

      const h = Math.max(3, Math.round(scale * item.height));

      if (x + w + 6 > side) {
        x = 6;
        y += height + 12;
        height = 0;
      }

      item.frame = [
        x,
        y,
        w,
        h
      ];
      x += w + 12;
      height = Math.max(height, h);
    }

    if (y + height + 6 <= side) {
      return;
    }
  }

  throw new Error("原画分件超出纹理画布");
}

/**
 * 将几何标注转换为运行时骨骼，仅导出关节点，分割轮廓留在制图端。
 * @param plan 从物种目录读取的原画标注。
 * @param plate 已切分画板。
 * @returns 对应 256 逻辑画布的分龄几何参数。
 */
function geometry(plan, plate) {
  const scale = plate.unit * 2;

  const pair = (xy, i) => {
    return xy * scale + plate.origin[i % 2];
  };

  const ellipse = ([
    x,
    y,
    rx,
    ry,
    angle = 0
  ]) => {
    return [
      pair(x, 0),
      pair(y, 1),
      rx * scale,
      ry * scale,
      angle
    ];
  };

  const [
    x,
    y,
    w,
    a = 0
  ] = plan.mouth;

  const bones = {};

  for (const [
    name,
    points
  ] of Object.entries(plan.bones)) {
    if (name !== "head") {
      bones[name] = points.slice(0, 4).map((v, i) => {
        return pair(v, i);
      });
    }
  }

  return {
    scale,
    body: plan.body.map((v, i) => {
      return pair(v, i);
    }),
    head: plan.head.map((v, i) => {
      return pair(v, i);
    }),
    mouth: [
      pair(x, 0),
      pair(y, 1),
      w * scale,
      a
    ],
    eyes: plan.eyes.map(item => {
      return ellipse(item);
    }),
    bones
  };
}

/**
 * 移除编译期图像对象，翻滚各视角仍为同一图层的独立纹理区域。
 * @param item 完成坐标回填的装箱部件。
 * @returns 可写入清单的图层属性。
 */
function descriptor(item) {
  const {
    image, width, height, views, ...part
  } = item;

  if (views) {
    part.views = views.map(view => {
      return descriptor(view);
    });
  }

  return part;
}

/**
 * 合并原画材质与该物种的互动道具，同一套清单适配两档纹理。
 * @param dir 物种制图目录。
 * @param stage 年龄序号。
 * @param original 存放原画的目录。
 * @param controls 道具与关节坐标。
 * @param colors 初始外观。
 * @returns 主纹理、分层清单和各自年龄的骨架。
 */
export default async function paint(dir, stage, original, controls, colors) {
  const plans = JSON.parse(await readFile(join(dir, "landmarks.json"), "utf8"));

  const plan = plans[stage];

  const plate = await cut(join(original, "source.png"), plan);

  const entries = tiles(plate, plan);

  entries.push(...await actionTiles(dir, stage, plate.area * plate.unit ** 2));

  const skin = geometry(plan, plate);

  const props = JSON.parse(await readFile(join(dir, "props.json"), "utf8"));

  const items = controls.filter(item => {
    return props.includes(item.id);
  });

  const vector = await atlas(items, colors);

  for (const {
    id, box, frame
  } of vector.layers) {
    const [
      left,
      top,
      width,
      height
    ] = frame.map(value => {
      return Math.round(value);
    });

    const image = sharp(vector.png).extract({
      left,
      top,
      width,
      height
    });

    const entry = {
      id,
      box,
      width,
      height,
      image
    };

    if (props.indexOf(id) < props.indexOf("body")) {
      entries.unshift(entry);
    } else {
      entries.push(entry);
    }
  }

  pack(entries);
  const surfaces = packViews(entries, side);

  const pieces = await Promise.all(surfaces.map(async item => {
    const [
      left,
      top,
      width,
      height
    ] = item.frame;

    const input = await item.image.resize(width, height, {
      fit: "fill"
    }).png().toBuffer();

    return {
      input,
      left,
      top
    };
  }));

  const png = await sharp({
    create: {
      width: side,
      height: side,
      channels: 4,
      background: "#00000000"
    }
  }).composite(pieces).png().toBuffer();

  const layers = entries.map(view => {
    return descriptor(view);
  });

  return {
    png,
    skin,
    layers
  };
}
