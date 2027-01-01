/**
 * 定义录制器获取画面叠加信息和写入音视频的回调。
 */
import type TTrack from "./TTrack";
import type IFrame from "./IFrame";

/**
 * 录制事件，电平为零到一，语音采样为单声道 16 kHz。
 */
interface ICallbacks {
  appStream: () => Promise<MediaStream>;
  chunk: (track: TTrack, data: Uint8Array) => Promise<void>;
  levels: (system: number, mic: number) => void;
  warning: (message: string) => void;
  ended: (reason?: string) => void;
  frame: (width: number, height: number) => IFrame;
  pcm: (data: Float32Array) => void;
}

export default ICallbacks;
