import type {
  IDraft,
  IRecording
} from "../../types";

/**
 * 优先恢复本地编辑草稿，首次打开按录制时的混音和实时字幕初始化。
 * @param item 本地录制历史条目。
 * @returns 以原片秒数为时间轴的非破坏性草稿。
 */
export default function initialDraft(item: IRecording): IDraft {
  return item.draft ?? {
    ranges: [
      {
        start: 0,
        end: item.duration
      }
    ],
    cues: item.cues,
    systemVolume: item.systemVolume,
    micVolume: item.micVolume,
    originalMix: true,
    style: {
      font: window.deskHub.mac ? "PingFang SC" : "Microsoft YaHei",
      size: 54,
      color: "#ffffff",
      outline: "#000000",
      stroke: 3,
      background: "#000000",
      opacity: 0,
      x: 0.5,
      y: 0.9
    }
  };
}
