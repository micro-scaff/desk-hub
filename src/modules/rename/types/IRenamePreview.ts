import type IRenameRow from "./IRenameRow";

/**
 * 只有已核对、无冲突且存在变更的预览才会获得一次性提交凭据。
 */
interface IRenamePreview {
  rows: IRenameRow[];
  ticket?: string;
}

export type { IRenamePreview as default };
