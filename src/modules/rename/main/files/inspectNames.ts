import {
  lstat
} from "node:fs/promises";
import {
  basename,
  dirname,
  join
} from "node:path";

import type {
  IRenameRow
} from "../../types";
import type IRenameFile from "./IRenameFile";
import checkName from "./checkName";
import readIdentity from "./readIdentity";

async function checkTarget(file: IRenameFile, name: string): Promise<string | undefined> {
  try {
    if (file.identity !== await readIdentity(file.path)) {
      return "原文件已变更";
    }
  } catch {
    return "原文件已移动或不可读";
  }

  if (name === basename(file.path)) {
    return;
  }

  try {
    await lstat(join(dirname(file.path), name));

    return "目标文件已存在";
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") {
      return "无法检查目标文件";
    }
  }
}

/**
 * 批内按目录检查重名，同时排除已有文件和悬空链接。执行前会再次检查。
 * @param files 原始文件列表。
 * @param names 顺序对应的目标名称。
 * @param restoring 是否正在恢复主进程记录的原名。
 * @returns 每个文件的名称及错误原因。
 */
export default async function inspectNames(files: IRenameFile[], names: string[], restoring = false): Promise<IRenameRow[]> {
  if (files.length !== names.length) {
    throw new Error("文件列表已变更，请重新选择。");
  }

  const counts = new Map<string, number>();

  const keys = files.map(({
    path
  }, index) => {
    const key = join(dirname(path), names[index]).normalize("NFC").toLowerCase();

    counts.set(key, (counts.get(key) ?? 0) + 1);

    return key;
  });

  return Promise.all(files.map(async (file, index) => {
    const next = names[index];

    const original = basename(file.path);

    if (original === next) {
      return {
        next,
        issue: await checkTarget(file, next)
      };
    }

    const problem = checkName(next, original, restoring);

    const duplicate = (counts.get(keys[index]) ?? 0) > 1;

    return {
      next,
      issue: problem ?? (duplicate ? "批次内重名" : await checkTarget(file, next))
    };
  }));
}
