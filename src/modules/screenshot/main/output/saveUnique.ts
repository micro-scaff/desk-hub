import {
  writeFile
} from "node:fs/promises";
import {
  join
} from "node:path";

import imageFileName from "@/shared/utils/imageFileName";

export default async function saveUnique(directory: string, png: Uint8Array, date = new Date()): Promise<string> {
  if (!directory) {
    throw new Error("请先选择截图目录。");
  }

  for (let n = 0; ; n++) {
    const path = join(directory, imageFileName("png", date, n));

    try {
      // eslint-disable-next-line no-await-in-loop -- 排他创建，重名时顺延一秒，保持文件名为 14 位数字。
      await writeFile(path, png, {
        flag: "wx",
        mode: 0o600
      });

      return path;
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "EEXIST") {
        throw error;
      }
    }
  }
}
