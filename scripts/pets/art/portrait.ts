/** 根据分龄原画的脸部中心选择图鉴头像构图。 */
import sharp from "sharp";

import type ISkin from "@/modules/pets/model/rig/ISkin";

/**
 * 在眼睛和颈部之间取景，逐级调整头像占比，长耳与短吻物种均保留透明空间。
 * @param frame 实际静态组装图。
 * @param skin 本阶段的原画骨架。
 * @returns 256 像素的透明头像。
 */
export default async function portrait(frame: Buffer, skin: ISkin): Promise<Buffer> {
  const alpha = await sharp(frame).resize(256).extractChannel("alpha").raw().toBuffer();

  const [
    nx,
    ny,
    fx,
    fy
  ] = skin.head;

  const x = .77 * fx + .23 * nx;

  const y = .81 * fy + .19 * ny;

  let best = Infinity;

  let crop = {
    left: 0,
    top: 0,
    width: 768,
    height: 768
  };

  for (let size = 208; size >= 42; size -= 2) {
    const left = Math.min(256 - size, Math.max(0, Math.round(x - size / 2)));

    const top = Math.min(256 - size, Math.max(0, Math.round(y - size / 2)));

    let count = 0;

    for (let i = top; i < top + size; i++) {
      for (let j = left; j < left + size; j++) {
        if (alpha[i * 256 + j] >= 24) {
          count++;
        }
      }
    }

    const score = Math.abs(count / (size * size) - .67);

    if (score < best) {
      best = score;
      crop = {
        left: left * 3,
        top: top * 3,
        width: size * 3,
        height: size * 3
      };
    }
  }

  return sharp(frame).extract(crop).resize(256).webp({
    quality: 94,
    alphaQuality: 100
  }).toBuffer();
}
