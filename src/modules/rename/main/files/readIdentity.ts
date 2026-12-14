import {
  lstat
} from "node:fs/promises";

/** 不跟随链接，防止把选择之后被替换的文件当成原文件。 */
export default async function readIdentity(path: string): Promise<string> {
  const info = await lstat(path, {
    bigint: true
  });

  if (!info.isFile() || info.ino === 0n) {
    throw new Error("请选择本地磁盘上的普通文件，不支持文件夹或快捷链接。");
  }

  return [
    info.dev,
    info.ino,
    info.birthtimeNs
  ].join("-");
}
