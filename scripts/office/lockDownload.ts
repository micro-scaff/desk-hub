/**
 * 保护同一版本的续传文件，防止开发和打包进程同时追加数据。
 */
import {
  existsSync,
  readFileSync,
  unlinkSync,
  writeFileSync
} from "node:fs";

/**
 * 仅在确认持锁进程已退出时允许其他任务接管文件。
 * @param lock 记录持锁进程号的文件路径。
 * @returns 原进程已退出时返回 true，锁仍在创建中或进程存活时返回 false。
 */
function isAbandoned(lock: string): boolean {
  const pid = Number(readFileSync(lock, "utf8"));

  if (!Number.isSafeInteger(pid) || pid <= 0) {
    return false;
  }

  try {

    // 信号 0 仅检查进程是否仍然存在，不中断正在进行的下载。
    process.kill(pid, 0);

    return false;
  } catch (error) {
    return error instanceof Error && "code" in error && error.code === "ESRCH";
  }
}

/**
 * 独占创建安装包的下载锁，允许接管已退出进程留下的进度。
 * @param path 正式安装包的缓存路径。
 * @returns 由调用方在下载结束后移除的锁文件路径。
 */
export default function lockDownload(path: string): string {
  const lock = `${path}.lock`;

  if (existsSync(lock) && isAbandoned(lock)) {
    unlinkSync(lock);
  }

  try {
    writeFileSync(lock, String(process.pid), {
      flag: "wx"
    });
  } catch (error) {
    if (error instanceof Error && "code" in error && error.code === "EEXIST") {
      throw new Error(`另一个任务正在下载 ${path}，请等待下载完成。`, {
        cause: error
      });
    }

    throw error;
  }

  return lock;
}
