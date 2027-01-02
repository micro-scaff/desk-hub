/**
 * 校验本地字幕模型和媒体处理程序的可用性。
 */
import {
  accessSync,
  constants,
  statSync
} from "node:fs";
import {
  isAbsolute
} from "node:path";

/**
 * 过滤搜索路径中失效、空白或不可读的文件。
 * @param path 候选资源绝对路径。
 * @param executable 是否还需当前用户拥有执行权限。
 * @returns 路径指向当前可用的本地文件时为真。
 */
export default function isLocalResource(path: unknown, executable = false): path is string {
  if (typeof path !== "string" || !isAbsolute(path)) {
    return false;
  }

  try {
    const stat = statSync(path);

    accessSync(path, executable ? constants.X_OK : constants.R_OK);

    return stat.isFile() && stat.size > 0;
  } catch {
    return false;
  }
}
