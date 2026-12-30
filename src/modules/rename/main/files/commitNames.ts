/* eslint-disable no-await-in-loop -- 事务必须串行执行，以便出错时只回滚已经成功的步骤。 */
import {
  link,
  unlink
} from "node:fs/promises";
import {
  basename,
  dirname,
  join
} from "node:path";

import type IRenameFile from "./IRenameFile";
import inspectNames from "./inspectNames";
import readIdentity from "./readIdentity";

interface IChange {
  from: IRenameFile;
  to: IRenameFile;
  removed: boolean;
}

async function verify(file: IRenameFile): Promise<void> {
  if (await readIdentity(file.path) !== file.identity) {
    throw new Error("文件已变更");
  }
}

/**
 * 逆序恢复原名，仅移除本批次创建且身份未变的新入口。
 * @param changes 已成功建立新名称的文件和原名移除状态。
 * @returns {Promise<void>} 回滚完成后结束，恢复失败时报告需手动检查的文件。
 */
async function rollback(changes: IChange[]): Promise<void> {
  const failed: string[] = [];

  for (const {
    from, to, removed
  } of changes.toReversed()) {
    try {
      await verify(to);

      if (removed) {
        await link(to.path, from.path);
      }

      await verify(from);
      await unlink(to.path);
    } catch {
      failed.push(basename(to.path));
    }
  }

  if (failed.length > 0) {
    throw new Error(`部分文件恢复失败，请检查以下文件并重新选择：${failed.join("、")}`);
  }
}

/**
 * 同目录硬链接以排他方式创建新名称，全部成功后才移除原名称。
 * @param files 待处理的文件。
 * @param names 核对通过的目标名。
 * @param restoring 是否正在恢复主进程记录的原名。
 * @returns 更名后的文件及身份标识。
 */
export default async function commitNames(files: IRenameFile[], names: string[], restoring = false): Promise<IRenameFile[]> {
  const rows = await inspectNames(files, names, restoring);

  const conflict = rows.find(row => {
    return row.issue;
  });

  if (conflict) {
    throw new Error(`${conflict.next}：${conflict.issue}，请刷新预览。`);
  }

  const next = files.map((file, index) => {
    return {
      ...file,
      path: join(dirname(file.path), names[index])
    };
  });

  const changes: IChange[] = [];

  try {
    for (const [
      index,
      from
    ] of files.entries()) {
      const to = next[index];

      if (from.path !== to.path) {
        await verify(from);
        await link(from.path, to.path);
        changes.push({
          from,
          to,
          removed: false
        });
      }
    }

    for (const change of changes) {
      await verify(change.from);
      await verify(change.to);
      await unlink(change.from.path);
      change.removed = true;
    }
  } catch {
    await rollback(changes);

    throw new Error("未完成重命名，已回退本次修改。请检查文件占用、写入权限及磁盘是否支持硬链接。");
  }

  return next;
}
