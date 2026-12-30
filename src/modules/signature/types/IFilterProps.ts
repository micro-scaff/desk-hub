import type IFilters from "./IFilters";

/**
 * 签名提取选项面板所用的当前设置与更新回调。
 */
interface IFilterProps {
  options: IFilters;

  /**
   * 应用新的笔迹提取设置并切回结果预览。
   * @param options 包含阈值、墨色和裁边开关的完整设置。
   * @returns {void} 由预览区重新生成透明签名。
   */
  update: (options: IFilters) => void;
}

export type { IFilterProps as default };
