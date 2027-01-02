/** 通过二维渲染器导出与应用待机姿态一致的静态预览。 */
import sharp from "sharp";

import raster from "../../../renderer/canvas2d/mesh/raster";
import type createRig from "../../../model/rig/createRig";

/**
 * 与应用共用顶点、三角形索引和透明度，离线生成默认静态图。
 * @param batch 已应用默认毛色和待机姿态的网格。
 * @param png 原画图集。
 * @param size 目标像素宽度。
 * @returns 默认姿态的透明 PNG。
 */
export default async function preview(batch: ReturnType<typeof createRig>, png: Buffer, size = 768): Promise<Buffer> {
  const side = size * 2;

  const {
    data, info
  } = await sharp(png).ensureAlpha().raw().toBuffer({
    resolveWithObject: true
  });

  const atlas = {
    data,
    width: info.width,
    height: info.height
  };

  const surface = new Uint8ClampedArray(side * side * 4);

  raster(batch, atlas)(surface, side);

  return sharp(surface, {
    raw: {
      width: side,
      height: side,
      channels: 4
    }
  }).
      resize(size, size).
      png().
      toBuffer();
}
