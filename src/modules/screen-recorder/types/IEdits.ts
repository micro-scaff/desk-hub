import type IRecording from "./IRecording";
import type IDraft from "./IDraft";

/**
 * 单条录制在各编辑面板之间共享的会话。
 */
interface IEdits {
  item: IRecording;
  draft: IDraft;
  change: (next: Partial<IDraft>, name?: string) => void;
  undo: () => void;
  canUndo: boolean;
  saved: boolean;
  flush: () => Promise<void>;
  busy: string;
  run: (label: string, task: () => Promise<void>) => Promise<void>;
  error: string;
  report: (error: string) => void;
  message: string;
  notify: (message: string) => void;
}

export default IEdits;
