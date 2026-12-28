import {
  open,
  unlink
} from "node:fs/promises";
import {
  join
} from "node:path";

import imageFileName from "@/shared/utils/imageFileName";

async function writeNew(path: string, png: Uint8Array): Promise<void> {
  const file = await open(path, "wx", 0o600);

  try {
    try {
      await file.writeFile(png);
    } finally {
      await file.close();
    }
  } catch (error) {
    await unlink(path);

    throw error;
  }
}

/**
 * 独占创建截图文件，重名时顺延命名，写入失败时移除不完整文件。
 * @param directory 本机保存目录。
 * @param png 已编码的图片内容。
 * @param date 文件名使用的本地时间。
 * @returns 成功保存的完整路径。
 */
export default async function saveUnique(directory: string, png: Uint8Array, date = new Date()): Promise<string> {
  if (!directory) {
    throw new Error("请先选择截图目录。");
  }

  for (let n = 0; ; n++) {
    const path = join(directory, imageFileName("png", date, n));

    try {
      // eslint-disable-next-line no-await-in-loop -- 排他创建，重名时顺延一秒，保持文件名为 14 位数字。
      await writeNew(path, png);

      return path;
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "EEXIST") {
        throw error;
      }
    }
  }
}
