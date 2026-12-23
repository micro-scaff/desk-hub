import type {
  TScanView
} from "../../types";
import type useScanQueue from "../../hooks/useScanQueue";

/** 扫描预览和工具栏共用的页面状态。 */
interface IPreviewProps {
  scans: ReturnType<typeof useScanQueue>;
  view: TScanView;
  switchView: (value: TScanView) => void;
  disabled: boolean;
}

export type { IPreviewProps as default };
