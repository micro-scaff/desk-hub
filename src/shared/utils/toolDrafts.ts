import type {
  TToolId
} from "@/shared/contracts/tools";

const drafts = new Set<{ tool: TToolId }>();

/**
 * 仅记录存在未保存表单的工具，不保存正文。新增和编辑表单可以同时存在。
 */
const toolDrafts = {

  /**
   * 登记一份仍有未保存内容的工具草稿。
   * @param tool 草稿所属工具的标识。
   * @returns 仅注销本次登记的函数。
   */
  track(tool: TToolId): () => void {
    const draft = {
      tool
    };

    drafts.add(draft);

    return () => {
      drafts.delete(draft);
    };
  },

  /**
   * 在保存工具开关前检查是否会停用含草稿的工具。
   * @param enabled 准备应用的工具启用状态。
   * @returns 首个受影响的工具标识，没有冲突时返回 undefined。
   */
  disabledBy(enabled: Record<TToolId, boolean>): TToolId | undefined {
    for (const {
      tool
    } of drafts) {
      if (enabled[tool] === false) {
        return tool;
      }
    }
  },

  /**
   * 在数据迁移前检查重新加载或停用工具是否会影响未保存的草稿。
   * @param reloads 导入后需要重新加载的类别。
   * @param disabled 导入后将被停用的工具。
   * @returns 首个受影响的工具标识，没有冲突时返回 undefined。
   */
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
