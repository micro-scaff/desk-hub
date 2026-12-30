import type {
  TScanView
} from "../../types";
import type useScanQueue from "../../hooks/useScanQueue";

/**
 * 扫描预览和工具栏共享的页面队列、当前视图、切换回调与操作锁定状态。
 */
interface IPreviewProps {
  scans: ReturnType<typeof useScanQueue>;
  view: TScanView;

  /**
   * 切换当前扫描页的预览内容。
   * @param value 要显示的原图、裁剪视图或扫描效果。
   * @returns {void} 保留该页的裁剪和增强设置。
   */
  switchView: (value: TScanView) => void;
  disabled: boolean;
}

export type { IPreviewProps as default };
