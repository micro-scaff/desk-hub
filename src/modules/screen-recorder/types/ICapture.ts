import type TAction from "./TAction";
import type IRecording from "./IRecording";

/**
 * 录制会话生命周期和最终文件的受限访问。
 */
interface ICapture {
  preview: MediaStream;
  action: (name: TAction) => Promise<void>;
  start: (trial: boolean, signal: AbortSignal) => Promise<void>;
  close: () => Promise<IRecording | undefined>;
}

export default ICapture;
