/**
 * 读取图片队列素材，在系统未声明媒体类型时按文件头补全格式。
 */
import validateSource from "./validateSource";
import type IImageInput from "./IImageInput";
import type IAsset from "./IAsset";

/**
 * 部分系统没有登记 WebP 等文件的类型。只检查前十二字节，完整内容仍交给位图解码器验证。
 * @param file 媒体类型为空的本地文件。
 * @returns 带有已识别媒体类型的原始文件内容，无法识别时交由原有校验拒绝。
 */
async function identify(file: File): Promise<File> {
  const bytes = new Uint8Array(await file.slice(0, 12).arrayBuffer());

  const header = String.fromCodePoint(...bytes);

  let type: string;

  if (header.startsWith("\u{89}PNG\r\n\u{1A}\n")) {
    type = "image/png";
  } else if (bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255) {
    type = "image/jpeg";
  } else if (header.startsWith("RIFF") && header.slice(8) === "WEBP") {
    type = "image/webp";
  } else {
    return file;
  }

  return new File([
    file
  ], file.name, {
    type,
    lastModified: file.lastModified
  });
}

/**
 * 校验原图格式、解码能力和分辨率，读取尺寸后立即释放位图。
 * @param input 待加入队列的图片内容、名称和方向。
 * @param signal 可选的导入取消信号，读取文件头或解码结束后停止未完成的导入。
 * @returns 保留输入信息并附加独立编号和原始像素尺寸的队列条目。
 */
export default async function readAsset(input: IImageInput, signal?: AbortSignal): Promise<IAsset> {
  signal?.throwIfAborted();
  const blob = !input.blob.type && input.blob instanceof File ? await identify(input.blob) : input.blob;

  signal?.throwIfAborted();
  validateSource(blob);
  const bitmap = await createImageBitmap(blob).catch(() => {
    throw new Error(`无法打开「${input.name}」，请检查文件内容。`);
  });

  const {
    width, height
  } = bitmap;

  bitmap.close();
  signal?.throwIfAborted();

  if (width * height > 40_000_000 || Math.max(width, height) > 16_384) {
    throw new Error(`「${input.name}」分辨率过高，请先缩小图片。`);
  }

  return {
    ...input,
    blob,
    id: crypto.randomUUID(),
    width,
    height
  };
}
