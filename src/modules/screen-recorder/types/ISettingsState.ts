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
  refresh: (windows: boolean) => Promise<void>;
  preset: (name: string) => void;
}

export default ISettingsState;
