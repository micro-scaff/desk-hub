import validateImage from "@/platform/images/validateImage";

/**
 * 从 PNG 文件头读取图片尺寸，同时检查格式、边长和总像素数。
 * @param png 待校验的完整图片数据。
 * @returns 原图的像素宽高。
 */
export default function pngSize(png: Uint8Array): {
  width: number;
  height: number;
} {
  validateImage(png);
  const header = Buffer.from(png.buffer, png.byteOffset, png.byteLength);

  if (
    header.length < 33 ||
    header.toString("hex", 0, 8) !== "89504e470d0a1a0a" ||
    header.toString("ascii", 12, 16) !== "IHDR"
  ) {
    throw new Error("截图格式无效。");
  }

  const width = header.readUInt32BE(16);

  const height = header.readUInt32BE(20);

  if (!width || !height || width * height > 40_000_000 || Math.max(width, height) > 16_384) {
    throw new Error("截图过大，请缩小选区。");
  }

  return {
    width,
    height
  };
}
