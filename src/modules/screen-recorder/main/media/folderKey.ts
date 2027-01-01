/**
 * 识别录制时创建的素材目录，防止同名目录被重新创建后误读或误删。
 */
import {
  lstat
} from "node:fs/promises";

/**
 * 记录目录的文件编号和创建时间，不跟随符号链接。
 * @param path 已校验的录制目录路径。
 * @returns 目录标识，路径指向其他类型时返回空值。
 */
export default async function folderKey(path: string): Promise<string | undefined> {
  const info = await lstat(path, {
    bigint: true
  });

  if (info.isDirectory()) {
    return `${info.ino}-${info.birthtimeNs}`;
  }
}
