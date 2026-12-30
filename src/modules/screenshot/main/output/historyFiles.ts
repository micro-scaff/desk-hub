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

/**
 * 写入和清理前确认历史目录没有被替换为指向其他目录的链接。
 * @param dir 待检查的历史目录。
 * @returns 目录检查通过的信号，无效或无法访问时抛出错误。
 */
async function check(dir: string): Promise<void> {
  const info = await lstat(dir);

  if (!info.isDirectory()) {
    throw new Error("截图历史目录不可用。");
  }
}

/**
 * 先写入同目录的临时文件，再将完整截图移至历史记录路径。
 * @param dir 存放历史副本的目录。
 * @param name 由历史记录生成的目标文件名。
 * @param data 完整的 PNG 数据。
 * @returns 截图副本保存完成的信号。
 */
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

/**
 * 只读取有限大小的普通文件，防止链接跳转或文件被换成大文件。
 * @param path 历史记录文件路径。
 * @param limit 允许读取的最大字节数。
 * @returns 通过文件类型和大小检查的内容。
 */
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

/**
 * 生成历史记录及大小估算，可编辑副本即使启用磁盘历史也只保存在内存。
 * @param png 需归档的成图或可编辑底图。
 * @param disk 是否将普通成图保留到磁盘。
 * @param draft 与底图配套的序列化标注。
 * @returns 新记录的元数据及需要保留在内存的内容。
 */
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

/**
 * 从内存或本地历史目录读取截图，按记录核对原始尺寸。
 * @param dir 存储磁盘副本的历史目录。
 * @param item 记录来源和预期尺寸的历史条目。
 * @returns 校验通过的 PNG 数据。
 */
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

/**
 * 删除指定历史副本，文件或目录已不存在时视为清理完成。
 * @param dir 存放历史副本的目录。
 * @param id 用作文件名的历史记录编号。
 * @returns 副本清理完成的信号。
 */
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
