import {
  constants,
  copyFileSync,
  existsSync,
  linkSync,
  mkdirSync,
  mkdtempSync,
  renameSync,
  rmSync,
  unlinkSync,
  writeFileSync
} from "node:fs";
import {
  dirname,
  join
} from "node:path";

import type ITransferFile from "./ITransferFile";

interface ICommitted {
  path: string;
  original?: string;
}

/**
 * 即使预览复核后同名图片才出现，也不可覆盖其他操作已保存的内容。
 * @param pending 已写入临时目录的图片路径。
 * @param path 准备创建的资源路径。
 * @returns {void} 无返回值。
 */
function createImage(pending: string, path: string): void {
  try {
    linkSync(pending, path);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "EEXIST") {
      throw error;
    }

    copyFileSync(pending, path, constants.COPYFILE_EXCL);
  }
}

/**
 * 所有新文件及回滚副本准备好后才逐个原子替换。临时目录与目标同卷。
 * @param files 本次需要同时提交的文件及其内容。
 * @returns {void} 无返回值。
 */
export default function replaceFiles(files: ITransferFile[]): void {
  const folders: string[] = [];

  const committed: ICommitted[] = [];

  let restored = true;

  try {
    const staged = files.map(({
      path, content, exclusive
    }) => {
      const dir = dirname(path);

      mkdirSync(dir, {
        recursive: true
      });

      const folder = mkdtempSync(join(dir, ".import-"));

      folders.push(folder);
      const pending = join(folder, "pending");

      const original = !exclusive && existsSync(path) ? join(folder, "original") : undefined;

      writeFileSync(pending, content, {
        mode: 0o600
      });

      if (original) {
        copyFileSync(path, original);
      }

      return {
        path,
        exclusive,
        original,
        pending
      };
    });

    for (const file of staged) {
      if (file.exclusive) {
        createImage(file.pending, file.path);
      } else {
        renameSync(file.pending, file.path);
      }

      committed.push(file);
    }
  } catch (error) {
    for (const {
      path, original
    } of committed) {
      try {
        if (original) {
          renameSync(original, path);
        } else {
          unlinkSync(path);
        }
      } catch (rollbackError) {
        restored = false;
        console.error(rollbackError);
      }
    }

    throw new Error(restored ? "无法写入迁移数据，原有数据已保留。请检查磁盘空间和目录权限。" : "恢复原文件失败，请保留数据目录中的 .import- 临时文件夹并检查存档。", {
      cause: error
    });
  } finally {
    if (restored) {
      for (const folder of folders) {
        try {
          rmSync(folder, {
            recursive: true,
            force: true
          });
        } catch (error) {
          console.warn(error);
        }
      }
    }
  }
}
