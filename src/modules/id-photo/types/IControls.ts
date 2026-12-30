import type IPortraitSettings from "./IPortraitSettings";

/**
 * 证件照尺寸与构图控件共享的照片设置及局部更新回调。
 */
interface IControls {
  settings: IPortraitSettings;

  /**
   * 将控件修改的选项合并到当前证件照设置。
   * @param next 要更新的尺寸、构图或其他照片参数。
   * @returns {void} 未指定的设置保持原值。
   */
  update: (next: Partial<IPortraitSettings>) => void;
}

export type { IControls as default };
