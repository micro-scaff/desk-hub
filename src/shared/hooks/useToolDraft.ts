import {
  useLayoutEffect
} from "react";

import type {
  TToolId
} from "@/shared/contracts/tools";
import toolDrafts from "@/shared/utils/toolDrafts";

/**
 * 表单未保存或正在插入图片时，提醒设置页避免卸载对应工具。
 * @param tool 所属工具。
 * @param pending 当前表单是否有未保存的内容。
 * @returns {void} 表单保存、放弃或卸载时自动注销。
 */
export default function useToolDraft(tool: TToolId, pending: boolean): void {
  useLayoutEffect(() => {
    return pending ? toolDrafts.track(tool) : undefined;
  }, [
    tool,
    pending
  ]);
}
