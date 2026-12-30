import {
  extname
} from "node:path";

/**
 * 排除设备名、路径分隔符和容易产生歧义的末尾字符。
 * @param name 本次目标名称。
 * @param original 当前文件名。
 * @param restoring 是否在恢复主进程记录的原名。
 * @returns 不允许的名称对应的原因。
 */
export default function checkName(name: string, original: string, restoring = false): string | undefined {
  if (!name.trim() || extname(name) !== extname(original) || name === extname(original)) {
    return "文件名不能为空";
  }

  if (!restoring && name.startsWith(".") && !original.startsWith(".")) {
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
