import type IOptions from "./IOptions";

/**
 * 包括导出预设和录制流程的完整参数。
 */
interface IConfig extends IOptions {
  preset: string;
  auto: boolean;
  countdown: number;
  duration: number;
  schedule: string;
  hideExtras: boolean;
  hideBar: boolean;
}

export default IConfig;
