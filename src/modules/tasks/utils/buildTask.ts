import type {
  ITask
} from "../types";

/** 快速添加时沿用旧结构，明确清空已有描述时保留空字符串。 */
export default function buildTask(item: ITask | undefined, title: string, due: string, description: string): ITask {
  const next: ITask = {
    id: item?.id ?? crypto.randomUUID(),
    done: item?.done ?? false,
    title: title.trim(),
    due
  };

  if (description || item?.description !== undefined) {
    next.description = description;
  }

  return next;
}
