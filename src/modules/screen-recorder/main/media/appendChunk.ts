/**
 * 分段写入当前录制的固定轨道，拒绝向已替换的同名目录或链接追加内容。
 */
import {
  appendFile,
  lstat
} from "node:fs/promises";
import {
  dirname
} from "node:path";

import type {
  TTrack
} from "../../types";
import type TEntry from "./TEntry";
import folderKey from "./folderKey";
import trackPath from "./trackPath";

/**
 * 追加前核对目录身份及轨道类型，首次写入时排他创建文件。
 * @param entry 接收本次分段的录制索引。
 * @param track 轨道名称。
 * @param bytes 需要追加的编码数据。
 * @returns 该分段写入磁盘后完成。
 */
export default async function appendChunk(entry: TEntry, track: TTrack, bytes: Uint8Array): Promise<void> {
  const path = trackPath(entry.directory, entry.fileStem, track);

  if (entry.folderKey !== await folderKey(dirname(path))) {
    throw new Error("录制目录已改变。");
  }

  const old = await lstat(path).catch((error: NodeJS.ErrnoException) => {
    if (error.code !== "ENOENT") {
      throw error;
    }
  });

  if (old && !old.isFile()) {
    throw new Error("录制目录已改变。");
  }

  await appendFile(path, bytes, {
    flag: old ? "a" : "ax",
    mode: 0o600
  });
}
