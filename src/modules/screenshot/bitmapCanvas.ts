/**
 * 将普通截图的首帧位图直接解码到画布，保留原始字节供异常回退。
 */
const headerSize = 54;

/**
 * 将取屏服务生成的自顶向下 32 位 BMP 直接写入画布。
 * @param bytes 包含位图头和 BGRA 像素的截图数据。
 * @returns 已填充的画布，格式不符或画布不可用时返回 undefined 以便浏览器解码。
 */
export default function bitmapCanvas(bytes: Uint8Array): HTMLCanvasElement | undefined {
  if (bytes.byteLength < headerSize) {
    return;
  }

  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);

  const width = view.getInt32(18, true);

  const height = -view.getInt32(22, true);

  const size = bytes.byteLength - headerSize;

  if (
    view.getUint16(0) !== 0x42_4D ||
    view.getUint32(2, true) !== bytes.byteLength ||
    view.getUint32(10, true) !== headerSize ||
    view.getUint32(14, true) !== 40 ||
    view.getUint16(26, true) !== 1 ||
    view.getUint16(28, true) !== 32 ||
    view.getUint32(30, true) !== 0 ||
    view.getUint32(34, true) !== size ||
    width <= 0 || height <= 0 || width > 16_384 || height > 16_384 ||
    width * height > 40_000_000 || width * height * 4 !== size
  ) {
    return;
  }

  try {
    const canvas = document.createElement("canvas");

    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext("2d", {
      alpha: false
    });

    if (!context) {
      return;
    }

    // 位图头长 54 字节，像素起点不保证按四字节对齐。让两个视图共用从零开始的像素偏移。
    const pixels = new DataView(bytes.buffer, bytes.byteOffset + headerSize, size);

    const rgba = new Uint8ClampedArray(size);

    const output = new DataView(rgba.buffer);

    // 按大端读取 BGRA，舍弃保留字节后以小端写入 RGBA。原始字节保持不变，便于失败回退。
    for (let i = 0; i < size; i += 4) {
      output.setUint32(i, (pixels.getUint32(i) >>> 8) | 0xFF_00_00_00, true);
    }

    context.putImageData(new ImageData(rgba, width, height), 0, 0);

    if (!context.isContextLost?.()) {
      return canvas;
    }
  } catch {

    // 画布不可用时仍可通过原图地址打开截图。
  }
}
