/**
 * 统一校验素材路径，旧版编号目录与未经确认的路径不参与读写和清理。
 */
import {
  isAbsolute,
  join
} from "node:path";

const stamp = /^\d{4}-\d{2}-\d{2}-\d{2}-\d{2}-\d{2}(?:-(?:[2-9]|[1-9]\d+))?$/u;

/**
 * 仅允许时间戳或附带从 2 开始的重名序号作为单层目录名。
 * @param directory 索引记录的绝对保存位置。
 * @param fileStem 录制开始时确定的磁盘名称。
 * @returns 素材目录的完整路径，缺失或不合法时返回空值。
 */
export default function recordingFolder(directory: unknown, fileStem: unknown): string | undefined {
  if (typeof directory !== "string" || !isAbsolute(directory) || directory.includes("\0") || directory.split(/[\\/]/u).includes("..")) {
    return;
  }

  if (typeof fileStem === "string" && stamp.test(fileStem)) {
    return join(directory, fileStem);
  }
}
