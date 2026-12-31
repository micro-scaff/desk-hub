import type IConfig from "./IConfig";

/**
 * 录制设置面板共享的预设与局部更新接口。
 */
interface ISetup {
  onSettings: () => void;
  value: IConfig;
  change: (partial: Partial<IConfig>) => void;
  warn: (error: unknown) => void;
}

export default ISetup;
