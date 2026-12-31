import {
  join,
  isAbsolute
} from "node:path";

import type {
  TTrack
} from "../../types";

/**
 * 只解析录制程序签发的标识与已知媒体轨道。
 * @param directory 主进程记录的保存目录。
 * @param id 录制标识。
 * @param track 轨道名。
 * @returns 轨道文件的绝对路径。
 */
export default function trackPath(directory: string, id: string, track: TTrack): string {
  if (!isAbsolute(directory) || typeof id !== "string" || !(/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/u).test(id) || ![
    "video",
    "mic",
    "system"
  ].includes(track)) {
    throw new Error("无效的录制或轨道。");
  }

  return join(directory, id, `${track}.webm`);
}
