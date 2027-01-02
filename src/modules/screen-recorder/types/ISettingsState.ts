/** 录制设置和本轮来源枚举状态。 */
import type IConfig from "./IConfig";
import type ISource from "./ISource";

/**
 * 准备页面的选项与设备来源。
 */
interface ISettingsState {
  value: IConfig;
  change: (options: Partial<IConfig>) => void;
  source?: ISource;
  sources: ISource[];
  needsAccess: boolean;
  refresh: (windows: boolean) => Promise<void>;
  preset: (name: string) => void;
}

export default ISettingsState;
