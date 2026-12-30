/**
 * 读取大小不超过 5 MB 的文本文件，识别带字节序标记的 UTF-16，并优先尝试 UTF-8。
 * @param file 用户选择或拖入的文本文件。
 * @returns 解码后的原文，UTF-8 校验失败时按 GB18030 解码。
 */
export default async function loadText(file: File): Promise<string> {
  if (file.size > 5 * 1024 * 1024) {
    throw new Error("请分批导入，每个文本文件不超过 5 MB。");
  }

  const bytes = new Uint8Array(await file.arrayBuffer());

  if (bytes[0] === 255 && bytes[1] === 254) {
    return new TextDecoder("utf-16le").decode(bytes);
  }

  if (bytes[0] === 254 && bytes[1] === 255) {
    return new TextDecoder("utf-16be").decode(bytes);
  }

  try {
    return new TextDecoder("utf-8", {
      fatal: true
    }).decode(bytes);
  } catch {
    return new TextDecoder("gb18030").decode(bytes);
  }
}
