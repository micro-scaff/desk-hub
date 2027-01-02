/**
 * 校验新文件名和主进程保留的撤销原名。
 */
import {
  basename,
  extname
} from "node:path";

/**
 * 新名称按跨平台规则校验，撤销时允许恢复本机原有的名称。
 * @param name 本次目标名称。
 * @param original 当前文件名。
 * @param restoring 是否在恢复主进程记录的原名。
 * @returns 不允许的名称对应的原因。
 */
export default function checkName(name: string, original: string, restoring = false): string | undefined {
  if (!name || extname(name) !== extname(original) || name === extname(original)) {
    return "文件名不能为空";
  }

  // 撤销名只来自本批次原路径。仍需限定为同目录单个文件，不能接受相对路径。
  if (restoring && process.platform !== "win32") {
    return name === "." || name === ".." || name.includes("\0") || basename(name) !== name ? "含无效字符或结尾" : undefined;
  }

  if (!name.trim()) {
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

  if (!restoring && Buffer.byteLength(name) > 255) {
    return "文件名过长";
  }
}
