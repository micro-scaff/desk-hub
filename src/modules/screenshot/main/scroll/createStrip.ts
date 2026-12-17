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

const columns = 64;

/** 只保存新增的图像条带。已截区域的灰度样本最多占 1 MiB，用于识别回滚。 */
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

  const sample = async (source: Uint8Array): Promise<Buffer> => {
    const pixels = await crop(source).
        resize(columns, height, {
          fit: "fill"
        }).
        greyscale().
        removeAlpha().
        raw().
        toBuffer();

    // 与接缝搜索一样忽略两侧边缘，滚动条显隐不应影响已截区域的识别。
    for (let row = 0; row < pixels.length; row += columns) {
      pixels.writeUInt16LE(0, row);
      pixels.writeUInt16LE(0, row + columns - 2);
    }

    return pixels;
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

  const history = Buffer.alloc(limit * columns);

  history.set(last);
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

    // 先核对整屏可见内容，再找局部接缝。回滚到重复段落时，局部相似不能作为新增依据。
    const seen = history.subarray(0, total * columns).lastIndexOf(next.subarray(skip * columns));

    if (seen !== -1 && seen % columns === 0) {
      const remaining = total - height + skip - seen / columns;

      return remaining > 0 ? `已截区域 · 再向下 ${remaining} px 回到末尾` : `已截 ${total} px · 继续向下滚动`;
    }

    const distance = findOffset(last, next, skip, columns);

    if (distance === undefined) {

      // 滚到起始位置上方或画面有细微变化时，反向比对只用来指引方向，不改动已拼好的长图。
      const back = findOffset(next, last, skip, columns);

      return back ? `已截 ${total} px · 请向下滚动` : "画面未对齐，请缓慢向上回滚";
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
      history.set(next.subarray((height - distance) * columns), total * columns);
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
