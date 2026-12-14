import {
  extname
} from "node:path";

/** 同时排除 Windows 设备名、路径分隔符和不同平台容易产生歧义的末尾字符。 */
export default function checkName(name: string, original: string): string | undefined {
  if (!name.trim() || extname(name) !== extname(original) || name === extname(original)) {
    return "文件名不能为空";
  }

  if (name.startsWith(".") && !original.startsWith(".")) {
    return "不能改为隐藏文件";
  }

  if ((/[<>:"/\\|?*]|[. ]$/u).test(name) || (/[\p{Cc}\u{202A}-\u{202E}\u{2066}-\u{2069}]/u).test(name)) {
    return "含无效字符或结尾";
  }

  if ((/^(?:con|prn|aux|nul|com[1-9¹²³]|lpt[1-9¹²³]) *(?:\.|$)/iu).test(name)) {
    return "系统保留名称";
  }

  if (Buffer.byteLength(name) > 255) {
    return "文件名过长";
  }
}
