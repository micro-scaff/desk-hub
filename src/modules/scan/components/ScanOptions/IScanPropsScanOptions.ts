import type useScanQueue from "../../hooks/useScanQueue";

/**
 * 扫描设置面板所需的页面队列，以及参数变更后切回扫描效果的回调。
 */
interface IScanProps {
  scans: ReturnType<typeof useScanQueue>;

  /**
   * 参数调整或重置后切换到当前页的扫描效果视图。
   * @returns {void} 由预览区按最新设置显示结果。
   */
  preview: () => void;
}

export type { IScanProps as default };
