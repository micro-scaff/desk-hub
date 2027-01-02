/**
 * 通过同目录临时文件提交导出结果，保护生成期间发生变化的目标文件。
 */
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

type TContent = Uint8Array | (() => Promise<Uint8Array>);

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

/**
 * 在生成文件前记录目标状态，提交前再次核对，避免覆盖其他程序的修改。
 * @param path 目标路径。
 * @param content 就绪的字节或异步生成字节的函数。
 * @param privateFile 是否只允许当前用户读写导出文件。
 * @returns 临时文件提交并清理完成的任务。
 */
async function write(path: string, content: TContent, privateFile: boolean): Promise<void> {
  const original = await inspect(path);

  if (original) {
    await access(path, constants.W_OK);
  }

  const bytes = typeof content === "function" ? await content() : content;

  const pending = join(dirname(path), `.export-${randomUUID()}.tmp`);

  const file = await open(pending, "wx", original || privateFile ? 0o600 : 0o666);

  try {
    try {
      await file.writeFile(bytes);

      if (original && !privateFile && process.platform !== "win32") {
        await file.chmod(Number(original.mode) & 0o777);
      }
    } finally {
      await file.close();
    }

    if (!original) {
      try {
        await create(pending, path);
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code === "EEXIST") {
          throw new Error("保存期间目标文件已变化，请重新选择保存位置。", {
            cause: error
          });
        }

        throw error;
      }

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
 * 在目标目录中完整写入再提交，拒绝同时覆盖同一目标。
 * @param path 用户在保存对话框中确认的目标路径。
 * @param content 待保存的字节或锁定目标后调用的异步生成函数。
 * @param privateFile 迁移存档使用仅本人可读写的权限，其他导出默认沿用原权限。
 * @returns 文件写入并替换成功后完成的任务。
 */
export default async function saveExport(path: string, content: TContent, privateFile = false): Promise<void> {
  const key = process.platform === "win32" ? path.toLowerCase() : path;

  if (saving.has(key)) {
    throw new Error("同名文件正在保存中，请稍后再试。");
  }

  saving.add(key);

  try {
    await write(path, content, privateFile);
  } finally {
    saving.delete(key);
  }
}
