import type useScanQueue from "../../hooks/useScanQueue";

/** ScanOptions 的组件参数。 */
interface IScanProps {
  scans: ReturnType<typeof useScanQueue>;
  preview: () => void;
}

export type { IScanProps as default };
