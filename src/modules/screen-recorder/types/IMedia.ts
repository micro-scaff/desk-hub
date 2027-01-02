/**
 * 定义录制媒体、离线字幕和保存目录的主窗口接口。
 */
import type TTrack from "./TTrack";
import type ICue from "./ICue";
import type IRecording from "./IRecording";
import type IDraft from "./IDraft";
import type IExport from "./IExport";
import type IEngine from "./IEngine";

/**
 * 主窗口使用的录制存储、转写与导出服务。
 */
interface IMedia {
  begin: (audioOnly: boolean) => Promise<string>;
  chunk: (id: string, track: TTrack, bytes: Uint8Array) => Promise<void>;
  finish: (id: string, duration: number, cues: ICue[], systemVolume: number, micVolume: number) => Promise<IRecording>;
  history: () => Promise<IRecording[]>;
  remove: (id: string) => Promise<void>;
  saveDraft: (id: string, draft: IDraft) => Promise<void>;
  exportMedia: (id: string, options: IExport) => Promise<boolean>;
  waveform: (id: string, track: TTrack) => Promise<number[]>;
  transcribe: (id: string, track: TTrack) => Promise<ICue[]>;
  detectSilence: (id: string, minimum: number) => Promise<{start: number;
end: number;}[]>;
  live: (data: Float32Array) => Promise<string>;
  engine: () => Promise<IEngine>;
  configure: (kind: "download") => Promise<IEngine>;
  directory: (action: boolean | "default" | "reset") => Promise<string>;
  space: () => Promise<number>;
}

export default IMedia;
