/**
 * 录制历史和导出共用的素材信息。
 */
import type IDraft from "./IDraft";
import type ICue from "./ICue";

/**
 * 本地素材及编辑历史，时长为秒，创建时间为毫秒时间戳。
 */
interface IRecording {
  id: string;

  /** 列表和编辑器显示的录制名称，保留原有时间格式。 */
  name: string;

  /** 素材目录及默认导出名称，不含扩展名，重名时带序号。 */
  fileStem: string;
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
