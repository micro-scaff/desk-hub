import {
  writeFile
} from "node:fs/promises";
import {
  join
} from "node:path";

export default async function saveUnique(directory: string, png: Uint8Array, date = new Date()): Promise<string> {
  if (!directory) {
    throw new Error("请先选择截图目录。");
  }

  const stamp = date.toISOString().replaceAll(/[:.]/g, "-");

  for (let n = 0; n < 100; n++) {
    const path = join(directory, `DeskHub-${stamp}${n ? `-${String(n)}` : ""}.png`);

    try {
      // eslint-disable-next-line no-await-in-loop -- 排他创建遇到重名才递增序号。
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

  throw new Error("图片重名，请换一个目录。");
}
