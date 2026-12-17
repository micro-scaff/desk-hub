import type {
  Display,
  NativeImage,
  Size
} from "electron";

// 与编辑画布的上限保持一致，避免在主进程为超大图片再分配整张位图。
const maxPixels = 40_000_000;

/** 分数缩放时逻辑尺寸取整可能有一像素偏差。只使用字节数能唯一确定的行宽。 */
function bitmapSize(width: number, height: number, bytes: number): Size | undefined {
  const pixels = bytes / 4;

  if (!Number.isSafeInteger(pixels) || pixels <= 0 || pixels > maxPixels) {
    return;
  }

  if (pixels === width * height) {
    return {
      width,
      height
    };
  }

  let match: Size | undefined;

  for (let w = Math.max(1, width - 1); w <= width + 1; w++) {
    const h = pixels / w;

    if (Number.isSafeInteger(h) && Math.abs(h - height) <= 1) {
      if (match) {
        return;
      }

      match = {
        width: w,
        height: h
      };
    }
  }

  return match;
}

/** 用于浮层预览和滚动续帧。macOS 和 Windows 的屏幕 BGRA 像素可以直接装入 32 位 BMP。 */
export default function overlayBitmap(thumbnail: NativeImage | Buffer, display: Display): Uint8Array | undefined {
  const {
    scaleFactor, size
  } = display;

  const width = Math.round(size.width * scaleFactor);

  const height = Math.round(size.height * scaleFactor);

  if (!Number.isSafeInteger(width * height) || width < 1 || height < 1 || width * height > maxPixels || Math.max(width, height) > 16_384) {
    return;
  }

  try {
    const bitmap = Buffer.isBuffer(thumbnail) ? thumbnail : thumbnail.toBitmap({
      scaleFactor
    });

    const actual = bitmapSize(width, height, bitmap.byteLength);

    if (!actual || Math.max(actual.width, actual.height) > 16_384) {
      return;
    }

    // 14 字节文件头和 40 字节信息头。高度取负，按屏幕从上到下读取，省去倒序和换色。
    const offset = 54;

    const bmp = Buffer.alloc(offset + bitmap.byteLength);

    bmp.write("BM");
    bmp.writeUInt32LE(bmp.length, 2);
    bmp.writeUInt32LE(offset, 10);
    bmp.writeUInt32LE(40, 14);
    bmp.writeInt32LE(actual.width, 18);
    bmp.writeInt32LE(-actual.height, 22);
    bmp.writeUInt16LE(1, 26);
    bmp.writeUInt16LE(32, 28);
    bmp.writeUInt32LE(bitmap.byteLength, 34);
    bmp.set(bitmap, offset);

    return bmp;
  } catch {

    // 无法取得位图时由调用方沿用 PNG 路径。

  }
}
