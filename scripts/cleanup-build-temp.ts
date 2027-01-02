/** 清理编译与打包的临时文件，区分必须清空的目录和可延后回收的目录。 */
import {
  rmSync
} from "node:fs";

/**
 * 为 Windows 上尚未释放的句柄留出重试时间，清空失败时阻止复用残留文件。
 * @param directory 本次构建独占的目录。
 * @returns {void} 无返回值。
 */
export function removeBuildDirectory(directory: string): void {
  rmSync(directory, {
    recursive: true,
    force: true,
    maxRetries: 5,
    retryDelay: 200
  });
}

/**
 * 回收本次构建不再使用的临时目录，回收失败时保留原始构建结果。
 * @param directory 临时目录或已封装的中间目录，不能传入最终安装包或共享缓存。
 * @returns {void} 无返回值。
 */
export default function cleanupBuildTemp(directory: string): void {
  try {
    removeBuildDirectory(directory);
  } catch (error) {
    console.warn(`未能清理构建临时目录，文件解除占用后可手动删除：${directory}`, error);
  }
}
