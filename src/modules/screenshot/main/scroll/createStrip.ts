import type {
  Sharp
} from "sharp";

import type {
  IRect
} from "@/shared/utils/geometry";

import findOffset from "./findOffset";

interface IStrip {
  add: (image: Uint8Array) => Promise<string>;
  finish: () => Promise<Uint8Array>;
}

/** 每次只保留新增的像素条带和上一帧的灰度样本。结束时一次性合成 PNG。 */
export default async function createStrip(first: Uint8Array, box: IRect, skip: number): Promise<IStrip> {
  const {
    default: sharp
  } = await import("sharp");

  const {
    x: left, y: top, width, height
  } = box;

  const crop = (source: Uint8Array): Sharp => {
    return sharp(source).extract({
      left,
      top,
      width,
      height
    });
  };

  const sample = (source: Uint8Array): Promise<Buffer> => {
    return crop(source).
        resize(64, height, {
          fit: "fill"
        }).
        greyscale().
        removeAlpha().
        raw().
        toBuffer();
  };

  const limit = Math.min(16_384, Math.floor(40_000_000 / width));

  if (width > 16_384 || height > limit) {
    throw new Error("选区分辨率过高，请缩小范围。");
  }

  const original = await sharp(first).metadata();

  if (left < 0 || top < 0 || width <= 0 || height <= 0 || left + width > original.width || top + height > original.height) {
    throw new Error("滚动选区超出屏幕范围，请重新框选。");
  }

  let last = await sample(first);

  let total = height;

  const parts = [
    {
      input: await crop(first).png().toBuffer(),
      left: 0,
      top: 0
    }
  ];

  async function add(image: Uint8Array): Promise<string> {
    const next = await sample(image);

    const distance = findOffset(last, next, skip);

    if (distance === undefined) {
      return "画面未对齐，请向上回滚一点";
    }

    if (distance > 0) {
      if (total + distance > limit) {
        return "已达长度上限，请完成截图";
      }

      const input = await sharp(image).
          extract({
            left,
            top: top + height - distance,
            width,
            height: distance
          }).
          png().
          toBuffer();

      parts.push({
        input,
        top: total,
        left: 0
      });
      last = next;
      total += distance;
    }

    return `已截 ${total} px · 继续向下滚动`;
  }

  return {
    add,
    finish: async () => {
      if (parts.length === 1) {
        return parts[0].input;
      }

      return sharp({
        create: {
          width,
          height: total,
          channels: 3,
          background: "white"
        }
      }).
          composite(parts).
          png().
          toBuffer();
    }
  };
}
