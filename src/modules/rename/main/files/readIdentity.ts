import {
  lstat
} from "node:fs/promises";

/**
 * 读取普通文件的身份标识，拒绝目录、符号链接和缺少文件编号的条目。
 * @param path 用户选中的本地文件路径。
 * @returns 由设备编号、文件编号及创建时间组成的标识。
 */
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
