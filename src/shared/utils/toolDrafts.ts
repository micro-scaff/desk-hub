import type {
  TToolId
} from "@/shared/contracts/tools";

const drafts = new Set<{ tool: TToolId }>();

/**
 * 仅记录存在未保存表单的工具，不保存正文。新增和编辑表单可以同时存在。
 */
const toolDrafts = {
  track(tool: TToolId): () => void {
    const draft = {
      tool
    };

    drafts.add(draft);

    return () => {
      drafts.delete(draft);
    };
  },
  disabledBy(enabled: Record<TToolId, boolean>): TToolId | undefined {
    for (const {
      tool
    } of drafts) {
      if (enabled[tool] === false) {
        return tool;
      }
    }
  },
  affected(reloads: readonly string[], disabled: readonly TToolId[] = []): TToolId | undefined {
    for (const {
      tool
    } of drafts) {
      if (reloads.includes(tool) || disabled.includes(tool)) {
        return tool;
      }
    }
  }
};

export default toolDrafts;
