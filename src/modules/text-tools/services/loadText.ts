/** 优先读取 UTF-8 文本，兼容 Windows 记事本和旧版 Excel 导出的常见编码。 */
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
