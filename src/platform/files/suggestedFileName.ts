/**
 * 校验另存为对话框的建议文件名，仅为严格的时间戳名称保留时间分隔符。
 * @param name 带扩展名的候选名称。
 * @param allowTimestamp 当前导出类型是否允许以本地日期和时间命名。
 * @param platform 目标系统，用于替换 Windows 文件名中不允许的冒号。
 * @returns 不含路径的文件名。
 */
export default function suggestedFileName(name: string, allowTimestamp: boolean, platform = process.platform): string {
  if (allowTimestamp && (/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}\.[a-z0-9]+$/iu).test(name)) {
    return platform === "win32" ? name.replaceAll(":", "：") : name;
  }

  return name.replaceAll(/[\\/:*?"<>|]/g, "_").replace(/^\.+/, "");
}
