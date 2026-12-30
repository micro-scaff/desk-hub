import {
  constants
} from "node:fs";
import {
  access,
  lstat
} from "node:fs/promises";
import {
  join
} from "node:path";

import imageFileName from "@/shared/utils/imageFileName";

/**
 * 只建议未占用的路径。目录不可用时仍让用户在原生对话框里选择保存位置。
 * @param format 用于生成文件扩展名的图像格式。
 * @param imageDirectory 可选的默认保存目录查询函数。
 * @returns 供保存对话框使用的候选路径或文件名。
 */
export default async function imageSavePath(format: string, imageDirectory?: () => Promise<string>): Promise<string> {
  const date = new Date();

  if (!imageDirectory) {
    return imageFileName(format, date);
  }

  try {
    const directory = await imageDirectory();

    await access(directory, constants.W_OK);

    for (let offset = 0; ; offset += 1) {
      const path = join(directory, imageFileName(format, date, offset));

      try {
        // eslint-disable-next-line no-await-in-loop -- 只有重名时才检查下一秒，悬空链接也视为已占用。
        await lstat(path);
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code === "ENOENT") {
          return path;
        }

        throw error;
      }
    }
  } catch {
    return imageFileName(format, date);
  }
}
