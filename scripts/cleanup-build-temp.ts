/** 回收本次编译或打包创建的独立临时目录。 */
import {
  rmSync
} from "node:fs";

/**
 * 为 Windows 上尚未释放的文件句柄留出重试时间，回收失败时保留原始构建结果。
 * @param directory 本次由 mkdtempSync 创建的临时目录，不能传入正式产物或共享缓存。
 * @returns {void} 无返回值。
 */
export default function cleanupBuildTemp(directory: string): void {
  try {
    rmSync(directory, {
      recursive: true,
      force: true,
      maxRetries: 5,
      retryDelay: 200
    });
  } catch (error) {
    console.warn(`未能清理构建临时目录，文件解除占用后可手动删除：${directory}`, error);
  }
}
