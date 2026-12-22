import {
  appendFile,
  mkdir
} from "node:fs/promises";
import {
  join
} from "node:path";

/**
 * 将下载失败和来源差异记录到用户数据目录，日志写入失败时静默降级。
 * @param root 应用用户数据根目录。
 * @param message 已整理的日志信息。
 * @returns 写入完成。
 */
export default async function calendarLog(root: string, message: string): Promise<void> {
  try {
    const folder = join(root, "resources", "logs");

    await mkdir(folder, {
      recursive: true
    });
    await appendFile(join(folder, "calendar.log"), `${new Date().toISOString()} ${message.replaceAll(/[\r\n]/g, " ")}\n`, "utf8");
  } catch {

    // 日志目录可能不可写，不能影响日历展示。
  }
}
