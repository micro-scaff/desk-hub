/** 按物种装配透明原画分件，原有互动道具保留各自的投影和动画。 */
import sharp from "sharp";

import {
  join
} from "node:path";
import {
  readFile
} from "node:fs/promises";

import type ICoat from "../../../renderer/avatar/types/ICoat";
import type ISurface from "../../../model/rig/types/ISurface";
import type ISkin from "../../../model/rig/types/ISkin";
import type IAvatarProps from "../../../types/avatar/IAvatarProps";
import type IFrame from "../types/IFrame";
import type ILandmarks from "../types/ILandmarks";
import type ILayer from "../types/ILayer";
import type ITexture from "../types/ITexture";
import type TBox from "../types/TBox";
import frameOf from "./frameOf";
import atlas from "./atlas";
import actionTiles from "../actions/actionTiles";
import packViews from "./packViews";
import cut from "../masks/cut";
import geometry from "../layers/geometry";
import tiles from "../layers/tiles";

interface IArtwork {
  png: Buffer;
  skin: ISkin;
  layers: (ISurface & IFrame)[];
}

const side = 2048;

/**
 * 去掉装箱用的图像对象和采样尺寸，保留运行时需要的图层或翻滚视角标注。
 * @param item 已排入图集的纹理。
 * @returns 含最终纹理范围的清单数据。
 */
function descriptor<T extends ITexture>(item: T): Omit<T, "image" | "width" | "height"> & {frame: TBox} {
  const {
    image, width, height, ...part
  } = item;

  return {
    ...part,
    frame: frameOf(item)
  };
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
export default async function paint(dir: string, stage: IAvatarProps["stage"], original: string, controls: ILayer[], colors: ICoat): Promise<IArtwork> {
  const plans: ILandmarks[] = JSON.parse(await readFile(join(dir, "landmarks.json"), "utf8"));

  const plan = plans[stage];

  const plate = await cut(join(original, "source.png"), plan);

  const {
    pieces: actions, scale
  } = await actionTiles(dir, stage, plate.area * plate.unit ** 2);

  // 以脚下中心为锚点，分件、五官、关节和静态预览共用校准后的坐标。
  if (scale < 1) {
    plate.unit *= scale;
    plate.origin[0] = 128 + (plate.origin[0] - 128) * scale;
    plate.origin[1] = 231 + (plate.origin[1] - 231) * scale;
  }

  const entries = tiles(plate, plan);

  entries.push(...actions);

  const skin = geometry(plan, plate);

  const props: string[] = JSON.parse(await readFile(join(dir, "props.json"), "utf8"));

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

  const surfaces = packViews(entries, side);

  const pieces = await Promise.all(surfaces.map(async item => {
    const [
      left,
      top,
      width,
      height
    ] = frameOf(item);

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

  const layers = entries.map(({
    views, ...tile
  }) => {
    const layer: ISurface & IFrame = descriptor(tile);

    if (views) {
      layer.views = views.map(view => {
        return descriptor(view);
      });
    }

    return layer;
  });

  return {
    png,
    skin,
    layers
  };
}
