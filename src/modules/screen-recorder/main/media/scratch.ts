import {
  mkdtemp,
  rm
} from "node:fs/promises";
import {
  join
} from "node:path";
import {
  tmpdir
} from "node:os";

/**
 * 为一次媒体处理建立私有临时目录，失败和正常结束均清理中间文件。
 * @param task 接收私有目录的异步任务。
 * @returns 任务结果。
 */
export default async function scratch<T>(task: (folder: string) => Promise<T>): Promise<T> {
  const folder = await mkdtemp(join(tmpdir(), "deskhub-media-"));

  try {
    return await task(folder);
  } finally {
    await rm(folder, {
      recursive: true,
      force: true,
      maxRetries: 3
    });
  }
}
