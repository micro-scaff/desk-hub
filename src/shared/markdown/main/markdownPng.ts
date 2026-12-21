import type {
  Sharp
} from "sharp";

import markdownImageLimit from "../utils/markdownImageLimit";

// JPEG 和 WebP 转为无损 PNG 后可能变大，存储与读取使用相同的上限。
const maxBytes = 32 * 1024 * 1024;

const pngHeader = Buffer.from("89504e470d0a1a0a", "hex");

const pngEnd = Buffer.from("0000000049454e44ae426082", "hex");

/** 先筛选文件头，避免将 SVG 等其他格式交给解码器。 */
async function decode(bytes: Uint8Array, stored: boolean): Promise<Sharp> {
  const header = Buffer.from(bytes.subarray(0, 12));

  const png = header.subarray(0, 8).equals(pngHeader);

  const jpeg = header[0] === 255 && header[1] === 216 && header[2] === 255;

  const webp = header.toString("latin1", 0, 4) === "RIFF" && header.toString("latin1", 8) === "WEBP";

  if (!png && (stored || (!jpeg && !webp))) {
    throw new Error("仅支持 PNG、JPEG 或 WebP 图片。");
  }

  const {
    default: sharp
  } = await import("sharp");

  const image = sharp(bytes, {
    limitInputPixels: 16_000_000
  });

  const meta = await image.metadata();

  if (meta.format !== (png ? "png" : (jpeg ? "jpeg" : "webp")) || Math.max(meta.width, meta.height) > 16_384) {
    throw new Error("图片格式或尺寸无效。");
  }

  return image;
}

async function normalize(bytes: Uint8Array): Promise<Buffer> {
  if (!(bytes instanceof Uint8Array) || bytes.length === 0 || bytes.length > markdownImageLimit) {
    throw new Error("请选择 16 MB 以内的图片。");
  }

  let png: Buffer;

  try {
    const image = await decode(bytes, false);

    // 按 EXIF 方向旋转后清除元数据，保留透明通道。动态图片仅取首帧。
    png = await image.rotate().png().toBuffer();
  } catch (error) {
    throw new Error("请使用有效的 PNG、JPEG 或 WebP 图片，像素不超过 1600 万，单边不超过 16384。", {
      cause: error
    });
  }

  if (png.length > maxBytes) {
    throw new Error("转为 PNG 后超过 32 MB，请缩小图片后重试。");
  }

  return png;
}

async function verify(bytes: Uint8Array): Promise<void> {
  if (!(bytes instanceof Uint8Array) || bytes.length === 0 || bytes.length > maxBytes) {
    throw new Error("图片为空或超过 32 MB。");
  }

  // 解码器可容忍缺失的 IEND 或尾随内容。存档只接受完整的 PNG 文件。
  if (!Buffer.from(bytes.subarray(-pngEnd.length)).equals(pngEnd)) {
    throw new Error("图片结尾异常。");
  }

  const image = await decode(bytes, true);

  // 文件可能已从外部修改。解码验证像素数据，仅保留极小的检查结果。
  await image.resize(1, 1).raw().toBuffer();
}

export default {
  maxBytes,
  normalize,
  verify
};
