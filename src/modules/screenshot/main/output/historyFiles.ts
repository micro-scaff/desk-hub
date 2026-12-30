import {
  randomUUID
} from "node:crypto";
import {
  lstat,
  mkdir,
  open,
  rename,
  unlink
} from "node:fs/promises";
import {
  join
} from "node:path";

import type IHistoryEntry from "./IHistoryEntry";
import pngSize from "./pngSize";

/** 写入和清理前确认历史目录没有被替换为指向其他目录的链接。 */
async function check(dir: string): Promise<void> {
  const info = await lstat(dir);

  if (!info.isDirectory()) {
    throw new Error("截图历史目录不可用。");
  }
}

/** 临时文件与目标位于同一目录，写入失败不能留下半张截图。 */
async function write(dir: string, name: string, data: Uint8Array): Promise<void> {
  await mkdir(dir, {
    recursive: true
  });
  await check(dir);
  const temp = join(dir, `.${randomUUID()}.tmp`);

  const file = await open(temp, "wx", 0o600);

  try {
    try {
      await file.writeFile(data);
    } finally {
      await file.close();
    }

    await rename(temp, join(dir, name));
  } catch (error) {
    await unlink(temp).catch(() => {
      return undefined;
    });

    throw error;
  }
}

/** 只读取有限大小的普通文件，防止链接跳转或文件被换成大文件。 */
async function load(path: string, limit: number): Promise<Buffer> {
  const info = await lstat(path);

  if (!info.isFile() || info.size > limit) {
    throw new Error("截图文件已更改。");
  }

  const file = await open(path, "r");

  try {
    const current = await file.stat();

    if (!current.isFile() || current.dev !== info.dev || current.ino !== info.ino || current.size !== info.size) {
      throw new Error("截图文件已更改。");
    }

    return await file.readFile();
  } finally {
    await file.close();
  }
}

function create(png: Uint8Array, disk: boolean, draft?: string): IHistoryEntry {
  const {
    width, height
  } = pngSize(png);

  const editable = draft !== undefined;

  const saved = disk && !editable;

  const created = Date.now();

  return {
    id: `${created}-${randomUUID()}-${width}x${height}.png`,
    created,
    width,
    height,
    editable,
    saved,
    size: png.byteLength + (draft?.length ?? 0) * 2,
    png: saved ? undefined : png,
    draft
  };
}

async function read(dir: string, item: IHistoryEntry): Promise<Uint8Array> {
  try {
    if (item.saved) {
      await check(dir);
    }

    const png = item.png ?? await load(join(dir, item.id), item.size);

    const {
      width, height
    } = pngSize(png);

    if (item.width === width && item.height === height) {
      return png;
    }
  } catch {

    // 使用统一提示，避免通过异常暴露本机路径。
  }

  throw new Error("截图文件已移动、被修改或无法访问，请检查文件后重试，或移除此记录。");
}

async function removeCache(dir: string, id: string): Promise<void> {
  try {
    await check(dir);
    await unlink(join(dir, id));
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") {
      throw error;
    }
  }
}

/**
 * 集中处理历史文件的校验、原子写入及历史文件删除。
 */
const historyFiles = {
  check,
  write,
  create,
  read,
  removeCache
};

export default historyFiles;
