import {
  constants
} from "node:fs";
import type {
  BigIntStats
} from "node:fs";
import {
  access,
  copyFile,
  link,
  lstat,
  open,
  rename,
  unlink
} from "node:fs/promises";
import {
  randomUUID
} from "node:crypto";
import {
  dirname,
  join
} from "node:path";

const saving = new Set<string>();

async function inspect(path: string): Promise<BigIntStats | undefined> {
  try {
    const info = await lstat(path, {
      bigint: true
    });

    if (!info.isFile()) {
      throw new Error("请选择普通文件作为保存位置。");
    }

    return info;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") {
      throw error;
    }
  }
}

async function create(pending: string, path: string): Promise<void> {
  try {
    await link(pending, path);
  } catch (error) {

    // 部分移动磁盘不支持硬链接，排他复制同样不会覆盖刚出现的文件。
    if ((error as NodeJS.ErrnoException).code === "EEXIST") {
      throw error;
    }

    await copyFile(pending, path, constants.COPYFILE_EXCL);
  }
}

async function write(path: string, bytes: Uint8Array): Promise<void> {
  const original = await inspect(path);

  if (original) {
    await access(path, constants.W_OK);
  }

  const pending = join(dirname(path), `.export-${randomUUID()}.tmp`);

  const file = await open(pending, "wx", original ? 0o600 : 0o666);

  try {
    try {
      await file.writeFile(bytes);

      if (original && process.platform !== "win32") {
        await file.chmod(Number(original.mode) & 0o777);
      }
    } finally {
      await file.close();
    }

    if (!original) {
      await create(pending, path);

      return;
    }

    const current = await inspect(path);

    if (!current || current.ino !== original.ino || current.dev !== original.dev
      || current.ctimeNs !== original.ctimeNs || current.mtimeNs !== original.mtimeNs || current.size !== original.size) {
      throw new Error("保存期间目标文件已变化，请重新选择保存位置。");
    }

    await rename(pending, path);
  } finally {
    await unlink(pending).catch((error: NodeJS.ErrnoException) => {
      if (error.code !== "ENOENT") {
        console.warn(error);
      }
    });
  }
}

/**
 * 在目标目录中完整写入再提交，保留旧文件权限，拒绝同时覆盖同一目标。
 * @param path 用户在保存对话框中确认的目标路径。
 * @param bytes 待保存的二进制内容。
 * @returns 文件写入并替换成功后完成的任务。
 */
export default async function saveExport(path: string, bytes: Uint8Array): Promise<void> {
  const key = process.platform === "win32" ? path.toLowerCase() : path;

  if (saving.has(key)) {
    throw new Error("同名文件正在保存中，请稍后再试。");
  }

  saving.add(key);

  try {
    await write(path, bytes);
  } finally {
    saving.delete(key);
  }
}
