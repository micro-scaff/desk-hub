/** 将头部和耳根的原画轮廓转换为单通道蒙版。 */
import sharp from "sharp";

import type TBox from "../../../scripts/art/types/TBox";

/**
 * 生成羽化蒙版，头部全部图层使用同一原画坐标。
 * @param box 原画像素边界。
 * @param path 蒙版路径。
 * @param softness 过渡宽度。
 * @returns 灰度覆盖率。
 */
export default async function mask(box: Readonly<TBox>, path: string, softness: number): Promise<Buffer> {
  const [
    x,
    y,
    w,
    h
  ] = box;

  const svg = `<svg width="${w}" height="${h}" xmlns="http://www.w3.org/2000/svg"><path fill="white" transform="translate(${-x},${-y})" d="${path}"/></svg>`;

  return sharp(Buffer.from(svg)).extractChannel(3).blur(softness).raw().toBuffer();
}
