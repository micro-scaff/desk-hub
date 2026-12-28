import {
  constants
} from "node:fs";
import {
  lstat,
  open
} from "node:fs/promises";
import {
  dirname,
  join
} from "node:path";

import isMarkdownImage from "@/shared/markdown/utils/isMarkdownImage";

/**
 * 读取资源文件或返回缺失状态，不跟随资源目录及文件中的符号链接。
 * @param root 本机资源目录。
 * @param path 合法的 Markdown 相对路径。
 * @returns 资源内容，文件尚不存在时返回 null。
 */
export default async function readResource(root: string, path: string): Promise<Uint8Array | null> {
  if (!isMarkdownImage(path)) {
    throw new Error("迁移图片路径无效。");
  }

  const target = join(root, path);

  try {
    for (const folder of [
      root,
      dirname(target)
    ]) {
      // eslint-disable-next-line no-await-in-loop -- 逐级确认目录，禁止沿符号链接访问外部文件。
      const info = await lstat(folder);

      if (!info.isDirectory()) {
        throw new Error("图片资源目录无效。");
      }
    }

    const entry = await lstat(target);

    if (!entry.isFile() || entry.nlink !== 1) {
      throw new Error("图片资源不是独立的普通文件。");
    }

    const file = await open(target, constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK);

    try {
      const info = await file.stat();

      if (info.ino !== entry.ino || info.dev !== entry.dev || !info.isFile()) {
        throw new Error("图片文件已变化。");
      }

      const data = await file.readFile();

      if (data.byteLength !== info.size) {
        throw new Error("读取期间图片文件已变化。");
      }

      return new Uint8Array(data);
    } finally {
      await file.close();
    }
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") {
      return null;
    }

    throw new Error(`无法读取迁移图片 ${path}。`, {
      cause: error
    });
  }
}
