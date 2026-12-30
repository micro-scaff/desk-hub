import {
  lstat,
  readdir
} from "node:fs/promises";
import {
  join
} from "node:path";

import type IHistoryEntry from "./IHistoryEntry";
import historyFiles from "./historyFiles";

const pattern = /^(\d{13})-[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}-(\d{1,5})x(\d{1,5})\.png$/u;

/**
 * 沿用旧缓存文件名，自动保存的 14 位时间戳文件不会被当作缓存。
 * @param id 历史缓存文件名。
 * @param size 文件字节数。
 * @returns 解析出的历史条目，不符合缓存规则时返回 undefined。
 */
function entry(id: string, size: number): IHistoryEntry | undefined {
  const match = pattern.exec(id);

  if (!match || !Number.isSafeInteger(size) || size < 33 || size > 120 * 1024 * 1024) {
    return;
  }

  const width = Number(match[2]);

  const height = Number(match[3]);

  if (!width || !height || width * height > 40_000_000 || Math.max(width, height) > 16_384) {
    return;
  }

  return {
    id,
    created: Number(match[1]),
    width,
    height,
    size,
    saved: true,
    editable: false
  };
}

/**
 * 仅按原有命名规则恢复历史目录下的 PNG，忽略外部文件引用和其他文件。
 * @param dir 历史目录。
 * @returns 按创建时间倒序排列的本地历史记录。
 */
export default async function historyIndex(dir: string): Promise<IHistoryEntry[]> {
  try {
    await historyFiles.check(dir);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") {
      return [];
    }

    throw error;
  }

  const items: IHistoryEntry[] = [];

  const files = await readdir(dir, {
    withFileTypes: true
  });

  for (const file of files) {
    if (!file.isFile() || !pattern.test(file.name)) {
      continue;
    }

    const path = join(dir, file.name);

    // eslint-disable-next-line no-await-in-loop -- 限制启动时同时打开的文件数。
    const info = await lstat(path).catch(() => {
      return undefined;
    });

    const item = info?.isFile() ? entry(file.name, info.size) : undefined;

    if (item) {
      items.push(item);
    }
  }

  return items.toSorted((a, b) => {
    return b.created - a.created;
  });
}
