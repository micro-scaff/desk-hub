import sharp from "sharp";

/**
 * 先读取文件头限制解码成本，再生成缩略动图和减少动态时使用的首帧。
 * @param bytes 上传文件内容。
 * @returns 原始文件及桌面播放所需图像。
 */
export default async function prepare(bytes: Uint8Array): Promise<Record<string, Uint8Array>> {
  if (!(bytes instanceof Uint8Array) || bytes.length === 0 || bytes.length > 12 * 1024 ** 2) {
    throw new Error("文件为空或超过 12 MB");
  }

  const header = Buffer.from(bytes.subarray(0, 12));

  if (!(header[0] === 255 && header[1] === 216 && header[2] === 255)
    && header.toString("ascii", 1, 4) !== "PNG" && header.toString("ascii", 0, 3) !== "GIF"
    && header.toString("ascii", 8, 12) !== "WEBP") {
    throw new Error("图片格式无效");
  }

  const options = {
    limitInputPixels: 48_000_000
  };

  const source = sharp(bytes, options);

  const {
    format, width, height, pages = 1, pageHeight
  } = await source.metadata();

  if (![
    "png",
    "jpeg",
    "gif",
    "webp"
  ].includes(format) || Math.max(width, height) > 4096
    || pages > 180 || width * (pageHeight ?? height) * pages > options.limitInputPixels) {
    throw new Error("请使用单边不超过 4096 像素、最多 180 帧、总像素不超过 4800 万的 PNG、JPG、WebP 或 GIF");
  }

  const size = {
    width: 640,
    height: 640,
    fit: "inside" as const,
    withoutEnlargement: true
  };

  const poster = await source.rotate().resize(size).webp({
    quality: 92
  }).toBuffer();

  const files: Record<string, Uint8Array> = {
    [`original.${format}`]: bytes,
    "poster.webp": poster
  };

  if (pages > 1) {
    files["motion.webp"] = await sharp(bytes, {
      ...options,
      animated: true
    }).resize(size).webp().toBuffer();
  }

  return files;
}
