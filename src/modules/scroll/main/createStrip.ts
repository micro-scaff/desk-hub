import type {
  IRect
} from "@/shared/utils/geometry";

import cropBitmap from "./cropBitmap";
import findHistory from "./findHistory";
import findOffset from "./findOffset";
import unaligned from "./unaligned";

interface IStrip {
  preferBitmap: boolean;
  add: (image: Uint8Array, signal?: AbortSignal) => Promise<string>;
  finish: () => Promise<Uint8Array>;
}

const columns = 64;

/**
 * 用首帧建立长图，保存新增像素条带及用于识别回滚的灰度样本。
 * @param first 整屏首帧的 PNG 数据。
 * @param box 从各帧中裁出的原图像素范围。
 * @param skip 匹配接缝时跳过的顶部遮挡行数。
 * @returns 支持逐帧拼接和最终 PNG 编码的长图处理器。
 */
export default async function createStrip(first: Uint8Array, box: IRect, skip: number): Promise<IStrip> {
  const {
    default: sharp
  } = await import("sharp");

  const {
    x: left, y: top, width, height
  } = box;

  const crop = async (source: Uint8Array): Promise<Buffer> => {
    if (source[0] === 0x42 && source[1] === 0x4D) {
      return cropBitmap(source, box);
    }

    return sharp(source).extract({
      left,
      top,
      width,
      height
    }).removeAlpha().raw().toBuffer();
  };

  const sample = async (source: Buffer): Promise<Buffer> => {
    const pixels = await sharp(source, {
      raw: {
        width,
        height,
        channels: 3
      }
    }).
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

  const start = await crop(first);

  let last = await sample(start);

  const history = Buffer.alloc(limit * columns);

  history.set(last);
  let total = height;

  // 只留选区新增行，避免滚动期间反复编解码整屏和每一条接缝。上限为 4000 万 RGB 像素。
  const parts = [
    start
  ];

  async function add(image: Uint8Array, signal?: AbortSignal): Promise<string> {
    signal?.throwIfAborted();
    const pixels = await crop(image);

    const next = await sample(pixels);

    signal?.throwIfAborted();

    // 先核对整屏可见内容，再找局部接缝。回滚到重复段落时，局部相似不能作为新增依据。
    const remaining = findHistory(history.subarray(0, total * columns), next.subarray(skip * columns), columns);

    if (remaining !== undefined) {
      return remaining > 0 ? `已截区域 · 再向下 ${remaining} px 回到末尾` : `已截 ${total} px · 每次向下滚半页`;
    }

    const distance = findOffset(last, next, skip, columns);

    if (distance === undefined) {

      // 滚到起始位置上方或画面有细微变化时，反向比对只用来指引方向，不改动已拼好的长图。
      const back = findOffset(next, last, skip, columns);

      return back ? `已截 ${total} px · 请向下滚动` : unaligned;
    }

    if (distance > 0) {
      if (total + distance > limit) {
        return "已达长度上限，请完成截图";
      }

      parts.push(Buffer.from(pixels.subarray((height - distance) * width * 3)));
      history.set(next.subarray((height - distance) * columns), total * columns);
      last = next;
      total += distance;
    }

    return `已截 ${total} px · 每次向下滚半页`;
  }

  return {

    // PNG 的内嵌色彩配置会让 sharp 转换到 sRGB，原生位图没有这一步。
    // 首帧带配置时全程沿用 PNG，避免同一页面在回滚时色差导致失配。
    preferBitmap: !original.hasProfile,
    add,
    finish: async () => {
      return sharp(parts.length === 1 ? start : Buffer.concat(parts), {
        raw: {
          width,
          height: total,
          channels: 3
        }
      }).
          png().
          toBuffer();
    }
  };
}
