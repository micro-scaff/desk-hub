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

import type ISheetPiece from "../types/ISheetPiece";
import type ISheetRegions from "../types/ISheetRegions";
import sheetAlpha from "./sheetAlpha";
import sheetCuts from "./sheetCuts";
import sheetRegions from "./sheetRegions";

/** 原始像素、每行像素数及姿态边界。 */
interface ISheetPlate extends ISheetRegions {
  data: Buffer;
  stride: number;
}

/**
 * 提取独立轮廓，给双线性过滤留两像素透明边。色调以透明度加权，脚掌下沿在完整矩形内取样。
 * @param plate 透明动作原画、像素归属与各姿势边界。
 * @param index 当前格在三行画板中的编号。
 * @returns 局部纹理、包围盒、实体面积、色调与下沿采样。
 */
function extract(plate: ISheetPlate, index: number): ISheetPiece {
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
 * 读取一张分龄动作画板，只有翻滚图需要额外处理半透明底色和手动分格。
 * @param dir 物种制图目录。
 * @param name 画板文件名。
 * @param columns 每行的姿势数，传零时自动识别翻滚视角。
 * @returns 按年龄行和姿势列排好的原画。
 */
async function readSheet(dir: string, name: string, columns: number): Promise<ISheetPiece[][]> {
  const file = join(dir, name);

  const roll = columns === 0;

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
    ? sheetCuts(data, info.width, JSON.parse(await readFile(cuts, "utf8")))
    : sheetRegions(data, info.width, columns, file);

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

/**
 * 从物种自己的动作画板输出三行原画。有独立行进补绘时只替换行走和奔跑两列。
 * @param dir 物种制图目录。
 * @param roll 是否读取多视角翻滚。
 * @returns 每个年龄从左到右的 RGBA 像素、尺寸、色调和下沿采样。
 */
export default async function actionSheet(dir: string, roll = false): Promise<ISheetPiece[][]> {
  if (roll) {
    return readSheet(dir, "roll.png", 0);
  }

  const rows = await readSheet(dir, "actions.png", 4);

  if (existsSync(join(dir, "locomotion.png"))) {
    const movement = await readSheet(dir, "locomotion.png", 2);

    for (const [
      stage,
      row
    ] of rows.entries()) {
      row.splice(0, 2, ...movement[stage]);
    }
  }

  return rows;
}
