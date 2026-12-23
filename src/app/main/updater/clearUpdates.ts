import {
  readdir,
  rm
} from "node:fs/promises";
import {
  join
} from "node:path";

import isNewerVersion from "./isNewerVersion";

/**
 * 清理已安装或被新版取代的 Windows 缓存，只匹配本应用的安装包和下载临时文件。
 * @param directory 专用缓存目录。
 * @param current 当前应用版本。
 * @param keep 本次选中的安装包名。没有可信新版本时保留待安装的包。
 * @returns 清理完成的异步任务。
 */
export default async function clearUpdates(directory: string, current: string, keep?: string): Promise<void> {
  const names = await readdir(directory).catch(() => {
    return [];
  });

  await Promise.all(names.map(async name => {
    const match = (/^(?:pending-)?(DeskHub-((?:0|[1-9]\d*)(?:\.(?:0|[1-9]\d*)){2})-Windows-(?:7-SP1|10-11)\.exe)$/).exec(name);

    if (name === "download.part" || (match && (keep ? match[1] !== keep : !isNewerVersion(current, match[2])))) {
      await rm(join(directory, name), {
        force: true
      }).catch(() => {

        // 安装器可能还在退出，留到下次启动再清理。
      });
    }
  }));
}
