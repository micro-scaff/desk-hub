/**
 * 按私有索引清理录制素材，限制可访问的目录和可删除的文件。
 */
import {
  constants
} from "node:fs";
import {
  lstat,
  open,
  readdir,
  readFile,
  realpath,
  rmdir,
  unlink
} from "node:fs/promises";
import {
  isAbsolute,
  join,
  relative
} from "node:path";

import sameWindowsDirectory from "./sameWindowsDirectory";
import type TEntry from "./TEntry";

const uuid = /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/u;

// 封装中断可能留下同目录的临时轨道，恢复时还会保留原片备份。
const track = /^(?:video|mic|system)\.webm(?:\.backup|-([a-f0-9-]{36})\.webm)?$/u;

function ignoreMissing(error: unknown): void {
  const {
    code
  } = error as NodeJS.ErrnoException;

  if (!code || ![
    "ENOENT",
    "ENOTDIR",
    "ELOOP",
    "ENAMETOOLONG"
  ].includes(code)) {
    throw error;
  }
}

/**
 * 校验录制目录及父路径，拒绝通过链接访问其他位置。
 * @param path 待检查的索引目录或素材目录。
 * @returns 路径为可安全清理的普通目录时返回 true。
 */
async function directory(path: string): Promise<boolean> {
  const info = await lstat(path);

  if (!info.isDirectory()) {
    return false;
  }

  // 同时检查父目录。macOS 的 /var 和 /tmp 是系统提供的 /private 别名。
  const actual = await realpath(path);

  if (process.platform === "win32") {
    return sameWindowsDirectory(path, actual);
  }

  return relative(path, actual) === "" ||
    (process.platform === "darwin" && (/^\/(?:var|tmp)\//u).test(path) && actual === `/private${path}`);
}

async function folderFor(path: string, id: string): Promise<string | undefined> {
  const entry = await lstat(path);

  if (!entry.isFile() || entry.nlink !== 1 || entry.size > 128 * 1024 * 1024) {
    return;
  }

  const file = await open(path, constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK);

  try {
    const current = await file.stat();

    if (!current.isFile() || current.ino !== entry.ino || current.dev !== entry.dev || current.size !== entry.size) {
      return;
    }

    const data = JSON.parse(await readFile(file, "utf8")) as Partial<TEntry> | null;

    if (data?.id !== id || typeof data.sealed !== "boolean" || !Number.isSafeInteger(data.created)) {
      return;
    }

    const base = data.directory;

    if (typeof base !== "string" || !isAbsolute(base) || base.includes("\0") || base.split(/[\\/]/u).includes("..")) {
      return;
    }

    return join(base, id);
  } catch (error) {
    if (!(error instanceof SyntaxError)) {
      throw error;
    }
  } finally {
    await file.close();
  }
}

async function clearEntry(path: string, id: string): Promise<void> {
  const folder = await folderFor(path, id);

  if (!folder || !await directory(folder)) {
    return;
  }

  const files = await readdir(folder, {
    withFileTypes: true
  });

  for (const file of files) {
    const match = track.exec(file.name);

    if (file.isFile() && match && (!match[1] || uuid.test(match[1]))) {
      // eslint-disable-next-line no-await-in-loop -- 串行删除已确认的轨道，遇到锁定文件立即停止。
      await unlink(join(folder, file.name)).catch(ignoreMissing);
    }
  }

  // 只移除空的录制子目录，保留用户另存的文件和自定义保存位置。
  try {
    await rmdir(folder);
  } catch (error) {
    const {
      code
    } = error as NodeJS.ErrnoException;

    if (code !== "ENOTEMPTY" && code !== "EEXIST") {
      throw error;
    }
  }
}

/**
 * 重置前按私有索引清理各保存位置的录制素材，保留索引供失败后重试。
 * @param root 录屏工具的私有索引目录。
 * @returns 所有可确认归属的录制素材已清理的任务。
 */
export default async function clearRecordings(root: string): Promise<void> {
  try {
    if (!await directory(root)) {
      return;
    }

    const names = await readdir(root);

    for (const name of names) {
      const id = name.slice(0, -5);

      if (name.endsWith(".json") && uuid.test(id)) {
        // eslint-disable-next-line no-await-in-loop -- 每次只读取一份可能包含大量字幕的索引。
        await clearEntry(join(root, name), id).catch(ignoreMissing);
      }
    }
  } catch (error) {
    ignoreMissing(error);
  }
}
