import type ICue from "./ICue";
import type ISubtitleStyle from "./ISubtitleStyle";

/**
 * 非破坏性编辑草稿，区间为按原片秒数保留的片段，音量零到二。
 */
interface IDraft {
  ranges: {start: number;
end: number;}[];
  cues: ICue[];
  style: ISubtitleStyle;
  systemVolume: number;
  micVolume: number;
  originalMix: boolean;
}

export default IDraft;
