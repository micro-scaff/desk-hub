import type {
  IRect
} from "@/shared/utils/geometry";

/**
 * 从自顶向下排列的 32 位 BGRA 截屏位图中直接提取选区。
 * @param bytes 取屏服务生成的 BMP 数据。
 * @param box 需要裁出的原图像素区域。
 * @returns 逐行排列的选区 RGB 像素。
 */
export default function cropBitmap(bytes: Uint8Array, box: IRect): Buffer {
  const header = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);

  const offset = 54;

  const stride = header.getInt32(18, true);

  const rows = -header.getInt32(22, true);

  const {
    x, y, width, height
  } = box;

  if (header.getUint32(10, true) !== offset || header.getUint16(28, true) !== 32 ||
    stride < x + width || rows < y + height || bytes.length !== offset + stride * rows * 4) {
    throw new Error("滚动截图的屏幕尺寸已变化，请重新框选。");
  }

  const pixels = Buffer.alloc(width * height * 3);

  let dest = 0;

  for (let row = y; row < y + height; row++) {
    let source = offset + (row * stride + x) * 4;

    for (let col = 0; col < width; col++) {
      pixels[dest++] = bytes[source + 2];
      pixels[dest++] = bytes[source + 1];
      pixels[dest++] = bytes[source];
      source += 4;
    }
  }

  return pixels;
}
