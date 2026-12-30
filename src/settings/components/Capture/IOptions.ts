import type IOutputSettings from "@/shared/contracts/capture/IOutputSettings";

/**
 * 截图输出设置、保存中的禁用状态及设置更新操作。
 */
interface IOptions {
  prefs: IOutputSettings;
  busy: boolean;

  /**
   * 等待截图设置变更并同步保存状态或错误提示。
   * @param result 主进程返回最新输出设置的任务。
   * @returns 设置面板完成状态同步的任务。
   */
  run: (result: Promise<IOutputSettings>) => Promise<void>;
}

export type { IOptions as default };
