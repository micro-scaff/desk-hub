/** 从物种的三龄补画生成姿态部件，使用与常规原画相同的逻辑画布和色调基准。 */
import sharp from "sharp";

import {
  existsSync
} from "node:fs";
import {
  readFile
} from "node:fs/promises";
import {
  join
} from "node:path";

import sheetAlpha from "./sheetAlpha.mjs";
import sheetRegions from "./sheetRegions.mjs";

/**
 * 提取独立轮廓，给双线性过滤留两像素透明边。色调以透明度加权，脚掌下沿在完整矩形内取样。
 * @param plate 透明动作原画、像素归属与各姿势边界。
 * @param index 当前格在三行画板中的编号。
 * @returns 局部纹理、包围盒、实体面积、色调与下沿采样。
 */
function extract(plate, index) {
  const {
    data, stride, labels, parts
  } = plate;

  const {
    left, top, right, bottom
  } = parts[index];

  const width = right - left + 5;

  const height = bottom - top + 5;

  const pixels = Buffer.alloc(width * height * 4);

  const rgb = [
    0,
    0,
    0
  ];

  const floor = Array.from({
    length: 40
  }, () => {
    return 0;
  });

  let weight = 0;

  let area = 0;

  let solid = 0;

  for (let p = 0; p < (height - 4) * (width - 4); p++) {
    const x = p % (width - 4) + 2;

    const y = Math.floor(p / (width - 4)) + 2;

    const src = (top + y - 2) * stride + left + x - 2;

    const alpha = data[4 * src + 3];

    if (!alpha || labels[src] !== index + 1) {
      continue;
    }

    pixels.writeUInt32LE(data.readUInt32LE(4 * src), 4 * (y * width + x));

    if (alpha > 80) {
      const i = Math.floor((x + .5) * floor.length / width);

      floor[i] = y + 1;
      solid++;
    }

    area += Number(alpha >= 24);
    weight += alpha;

    rgb[0] += alpha * data[4 * src];
    rgb[1] += alpha * data[4 * src + 1];
    rgb[2] += alpha * data[4 * src + 2];
  }

  return {
    width,
    height,
    area,
    solid,
    pixels,
    tone: rgb.map(sum => {
      return Math.round(sum / weight);
    }),
    floor: floor.map(value => {
      return Math.round(1000 * value / height) / 1000;
    })
  };
}

/**
 * 对手工指定的分格建立和自动分割相同的像素归属，坐标为原稿像素的半开区间。
 * @param data 四通道画板。
 * @param width 画板宽度。
 * @param rows 每龄从左到右的 [左, 上, 右, 下] 像素边界。
 * @returns 单体边界与像素编号。
 */
function manual(data, width, rows) {
  if (rows.length !== 3 || rows.some(row => {
    return !Array.isArray(row) || row.length < 4 || row.length > 8;
  })) {
    throw new Error("翻滚原画应有三个年龄，每龄四至八个视角");
  }

  const labels = new Uint8Array(data.length / 4);

  const parts = [];

  for (const rect of rows.flat()) {
    const [
      x0,
      y0,
      x1,
      y1
    ] = rect;

    if (rect.length !== 4 || rect.some(value => {
      return !Number.isSafeInteger(value);
    }) || x0 < 0 || y0 < 0 || x0 >= x1 || y0 >= y1 || x1 > width || y1 * width > labels.length) {
      throw new Error(`翻滚分格越界 ${rect}`);
    }

    const part = {
      left: x1,
      right: x0,
      top: y1,
      bottom: y0
    };

    parts.push(part);

    for (let n = 0; n < (y1 - y0) * (x1 - x0); n++) {
      const x = x0 + n % (x1 - x0);

      const y = y0 + Math.floor(n / (x1 - x0));

      const i = y * width + x;

      if (data[4 * i + 3] > 2) {
        if (labels[i] > 0) {
          throw new Error(`翻滚分格重复包含相同部位 ${rect}`);
        }

        labels[i] = parts.length;
        part.left = Math.min(part.left, x);
        part.right = Math.max(part.right, x);
        part.top = Math.min(part.top, y);
        part.bottom = Math.max(part.bottom, y);
      }
    }

    if (part.left >= part.right || part.top >= part.bottom) {
      throw new Error(`空白翻滚视角 ${rect}`);
    }
  }

  return {
    labels,
    parts,
    counts: rows.map(row => {
      return row.length;
    })
  };
}

/**
 * 从物种自己的动作画板输出三行原画。标注与装箱共用此入口和相同的透明边距。
 * @param dir 物种制图目录。
 * @param roll 是否读取多视角翻滚。
 * @returns 每个年龄从左到右的 RGBA 像素、尺寸、色调和下沿采样。
 */
export default async function actionSheet(dir, roll = false) {
  const file = join(dir, roll ? "roll.png" : "actions.png");

  const {
    data, info
  } = await sharp(file).ensureAlpha().raw().toBuffer({
    resolveWithObject: true
  });

  if (roll) {
    sheetAlpha(data);
  }

  const cuts = join(dir, "rollCuts.json");

  const regions = roll && existsSync(cuts)
    ? manual(data, info.width, JSON.parse(await readFile(cuts, "utf8")))
    : sheetRegions(data, info.width, roll ? 0 : 4, file);

  const plate = {
    data,
    stride: info.width,
    ...regions
  };

  let index = 0;

  return regions.counts.map(length => {
    return Array.from({
      length
    }, () => {
      const part = extract(plate, index++);

      if (!part.area || !part.floor.some(Boolean)) {
        throw new Error(`${file} 第 ${index} 格未找到实体像素`);
      }

      return part;
    });
  });
}
