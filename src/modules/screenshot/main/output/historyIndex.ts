import {
  lstat,
  readdir
} from "node:fs/promises";
import {
  isAbsolute,
  join
} from "node:path";

import type IHistoryEntry from "./IHistoryEntry";
import historyFiles from "./historyFiles";

const indexName = "references.json";

const limit = 100;

const pattern = /^(\d{13})-[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}-(\d{1,5})x(\d{1,5})\.png$/u;

/** 沿用旧缓存文件名，自动保存的 14 位时间戳文件不会被当作缓存。 */
function entry(id: string, size: number, path?: string, digest?: string): IHistoryEntry | undefined {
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
    saved: Boolean(path),
    cached: !path,
    editable: false,
    path,
    digest
  };
}

async function references(dir: string): Promise<IHistoryEntry[]> {
  const items: IHistoryEntry[] = [];

  try {
    const bytes = await historyFiles.load(join(dir, indexName), 4 * 1024 * 1024);

    const rows: unknown = JSON.parse(bytes.toString("utf8"));

    if (Array.isArray(rows)) {
      for (const row of rows.slice(0, limit)) {
        if (typeof row?.id !== "string" || typeof row.path !== "string" || !isAbsolute(row.path) ||
          row.path.includes("\0") || typeof row.digest !== "string" || !(/^[\da-f]{64}$/u).test(row.digest)) {
          continue;
        }

        const item = entry(row.id, row.size, row.path, row.digest);

        if (item && items.every(other => {
          return other.id !== item.id && other.path !== item.path;
        })) {
          items.push(item);
        }
      }
    }
  } catch {

    // 旧版本没有引用索引，单独损坏的索引也不影响缓存恢复。
  }

  return items;
}

async function open(dir: string): Promise<IHistoryEntry[]> {
  try {
    await historyFiles.check(dir);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") {
      return [];
    }

    throw error;
  }

  const items = await references(dir);

  const files = await readdir(dir, {
    withFileTypes: true
  });

  for (const file of files) {
    if (!file.isFile() || !pattern.test(file.name)) {
      continue;
    }

    const path = join(dir, file.name);

    if (items.some(item => {
      return item.path === path || item.id === file.name;
    })) {
      continue;
    }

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

/** 只持久化外部文件引用，不写入草稿、缓存图片或标注内容。 */
async function save(dir: string, items: IHistoryEntry[]): Promise<void> {
  const rows = items.filter(item => {
    return item.saved;
  }).map(({
    id, path, digest, size
  }) => {
    return {
      id,
      path,
      digest,
      size
    };
  });

  await historyFiles.write(dir, indexName, JSON.stringify(rows));
}

async function record(dir: string, items: IHistoryEntry[], next: IHistoryEntry): Promise<IHistoryEntry[]> {
  let count = 1;

  const records = items.filter(item => {
    if (item.saved) {
      return item.path !== next.path && ++count <= limit;
    }

    return !item.cached || join(dir, item.id) !== next.path;
  });

  records.unshift(next);
  await save(dir, records);

  return records;
}

/**
 * 加载本机历史和保存文件的引用索引。外置盘上的原文件按需读取。
 */
const historyIndex = {
  open,
  save,
  record
};

export default historyIndex;
