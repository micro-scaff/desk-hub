/**
 * 将系统屏幕像素封装为无损位图，校验缩放后的实际尺寸。
 */
import type {
  Display,
  NativeImage,
  Size
} from "electron";

// 与编辑画布的上限保持一致，避免在主进程为超大图片再分配整张位图。
const maxPixels = 40_000_000;

// 14 字节文件头和 40 字节信息头，原生取屏在像素前预留同样的空间。
const headerSize = 54;

/**
 * 负高度的 32 位 BMP 按屏幕从上到下存储 BGRA，无需倒序和换色。
 * @param bmp 预留 BMP 文件头空间的像素缓冲区。
 * @param width 位图宽度。
 * @param height 位图高度。
 * @returns 写入文件头后的原缓冲区。
 */
function writeHeader(bmp: Buffer, width: number, height: number): Buffer {
  bmp.fill(0, 0, headerSize);
  bmp.write("BM");
  bmp.writeUInt32LE(bmp.length, 2);
  bmp.writeUInt32LE(headerSize, 10);
  bmp.writeUInt32LE(40, 14);
  bmp.writeInt32LE(width, 18);
  bmp.writeInt32LE(-height, 22);
  bmp.writeUInt16LE(1, 26);
  bmp.writeUInt16LE(32, 28);
  bmp.writeUInt32LE(bmp.length - headerSize, 34);

  return bmp;
}

/**
 * 分数缩放时逻辑尺寸取整可能有一像素偏差。只使用字节数能唯一确定的行宽。
 * @param width 由逻辑宽度换算的预期像素宽度。
 * @param height 由逻辑高度换算的预期像素高度。
 * @param bytes 不含文件头的像素字节数。
 * @returns 可唯一确定的位图尺寸，否则返回 undefined。
 */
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

/**
 * 用于浮层预览和滚动续帧。macOS 和 Windows 的屏幕 BGRA 像素可以直接装入 32 位 BMP。
 * @param thumbnail 系统返回的屏幕图像或原生像素缓冲区。
 * @param display 提供逻辑尺寸与缩放比例的显示器。
 * @returns 可直接解码的 BMP 数据，无法安全转换时返回 undefined。
 */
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
    if (Buffer.isBuffer(thumbnail)) {
      const bytes = width * height * 4;

      if (thumbnail.length === bytes + headerSize) {
        return writeHeader(thumbnail, width, height);
      }

      // 旧原生模块只返回 BGRA，尺寸必须完全一致。
      if (thumbnail.length !== bytes) {
        return;
      }
    }

    const bitmap = Buffer.isBuffer(thumbnail) ? thumbnail : thumbnail.toBitmap({
      scaleFactor
    });

    const actual = bitmapSize(width, height, bitmap.byteLength);

    if (!actual || Math.max(actual.width, actual.height) > 16_384) {
      return;
    }

    // 独占缓冲区，避免整屏先清零再复制。只在像素完整写入且文件头全部初始化后返回。
    const bmp = Buffer.allocUnsafeSlow(headerSize + bitmap.byteLength);

    if (bitmap.copy(bmp, headerSize) !== bmp.byteLength - headerSize) {
      return;
    }

    return writeHeader(bmp, actual.width, actual.height);
  } catch {

    // 无法取得位图时由调用方沿用 PNG 路径。

  }
}
