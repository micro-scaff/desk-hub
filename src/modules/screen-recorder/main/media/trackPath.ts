/**
 * 解析录制、回放、封装和删除操作使用的固定轨道文件路径。
 */
import {
  join
} from "node:path";

import type {
  TTrack
} from "../../types";
import recordingFolder from "./recordingFolder";

/**
 * 只解析录制服务创建的时间目录与已知媒体轨道。
 * @param directory 主进程记录的保存目录。
 * @param fileStem 录制开始时分配的磁盘名称，含可能的重名序号。
 * @param track 轨道名。
 * @returns 轨道文件的绝对路径。
 */
export default function trackPath(directory: string, fileStem: string, track: TTrack): string {
  const folder = recordingFolder(directory, fileStem);

  if (!folder || ![
    "video",
    "mic",
    "system"
  ].includes(track)) {
    throw new Error("无效的录制或轨道。");
  }

  return join(folder, `${track}.webm`);
}
