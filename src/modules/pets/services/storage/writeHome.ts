/** 由宠物主进程在同一目录内替换完整档案，避免写入中断损坏已有文件。 */
import {
  randomUUID
} from "node:crypto";
import {
  closeSync,
  mkdirSync,
  openSync,
  renameSync,
  rmSync,
  writeFileSync
} from "node:fs";
import {
  dirname,
  join
} from "node:path";

import type IPetHome from "../../types/pet/IPetHome";
import homePath from "./path";

/**
 * 排他创建临时文件，关闭后再替换目标。写入失败时只清理本次创建的文件。
 * @param home 已完成业务校验的宠物档案。
 * @returns {void} 无返回值。
 */
export default function writeHome(home: IPetHome): void {
  const file = homePath();

  const folder = dirname(file);

  const pending = join(folder, `.${randomUUID()}.tmp`);

  const content = JSON.stringify(home, null, 2);

  mkdirSync(folder, {
    recursive: true
  });
  const handle = openSync(pending, "wx", 0o600);

  try {
    try {
      writeFileSync(handle, content, "utf8");
    } finally {
      closeSync(handle);
    }

    renameSync(pending, file);
  } catch (error) {
    rmSync(pending, {
      force: true
    });

    throw error;
  }
}
