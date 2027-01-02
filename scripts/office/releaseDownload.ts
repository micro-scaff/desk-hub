/** 释放构建依赖下载锁和不再使用的片段，保留下载和校验本身的结果。 */
import {
  rm
} from "node:fs/promises";
import {
  setTimeout
} from "node:timers/promises";

const transient = new Set([
  "EPERM",
  "EBUSY",
  "EACCES"
]);

/**
 * 仅删除本次持锁期间不再使用的文件，遇到短暂占用时重试，仍失败则记录路径。
 * @param file 下载锁、成功下载后剩余的片段或备用源提取过程的临时文件。
 * @returns {Promise<void>} 文件释放或记录清理警告后结束。
 */
export default async function releaseDownload(file: string): Promise<void> {
  for (let attempt = 0; ; attempt++) {
    try {
      // eslint-disable-next-line no-await-in-loop -- 每次只发起一次非递归删除。
      await rm(file, {
        force: true
      });

      return;
    } catch (error) {
      const busy = error instanceof Error && "code" in error && transient.has(String(error.code));

      if (!busy || attempt >= 3) {
        console.warn(`未能清理下载临时文件，进程退出后可重试：${file}`, error);

        return;
      }

      // eslint-disable-next-line no-await-in-loop -- 等待 Windows 释放文件句柄后再重试。
      await setTimeout((attempt + 1) * 100);
    }
  }
}
