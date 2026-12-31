import type IDraft from "./IDraft";
import type ICue from "./ICue";

/**
 * 本地素材及编辑历史，时长为秒，创建时间为毫秒时间戳。
 */
interface IRecording {
  id: string;
  name: string;
  created: number;
  duration: number;
  audioOnly: boolean;
  size: number;
  recovered: boolean;
  urls: {video: string;
system?: string;
mic?: string;};
  draft?: IDraft;
  cues: ICue[];
  systemVolume: number;
  micVolume: number;
}

export default IRecording;
