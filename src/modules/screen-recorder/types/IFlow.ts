import type IStatus from "./IStatus";
import type IConfig from "./IConfig";
import type TAction from "./TAction";

/**
 * 录制与预览界面共用的状态和控制操作。
 */
interface IFlow {
  phase: string;
  error: string;
  status?: IStatus;
  stream?: MediaStream;
  warn: (value: unknown) => void;
  run: (settings: IConfig, mode: "record" | "test" | "preview") => Promise<void>;
  stop: () => Promise<void>;
  action: (name: TAction) => void;
}

export default IFlow;
