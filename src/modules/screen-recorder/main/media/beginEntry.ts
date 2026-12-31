import {
  randomUUID
} from "node:crypto";
import {
  mkdir
} from "node:fs/promises";
import {
  join
} from "node:path";

import recordingName from "../../utils/recordingName";
import type TEntry from "./TEntry";

/**
 * 创建本次录制的空目录和预先写入的恢复信息。
 * @param root 索引目录。
 * @param directory 录制素材位置。
 * @param audioOnly 是否仅录音。
 * @returns 尚未开始接收片段的初始记录。
 */
export default async function beginEntry(root: string, directory: string, audioOnly: boolean): Promise<TEntry> {
  const id = randomUUID();

  await mkdir(root, {
    recursive: true,
    mode: 0o700
  });
  await mkdir(directory, {
    recursive: true
  });
  await mkdir(join(directory, id), {
    mode: 0o700
  });
  const created = Date.now();

  return {
    directory,
    id,
    audioOnly,
    created,
    name: recordingName(created),
    sealed: false,
    recovered: true,
    systemVolume: 1,
    micVolume: 1,
    cues: [],
    urls: {
      video: ""
    },
    size: 0,
    duration: 0
  };
}
