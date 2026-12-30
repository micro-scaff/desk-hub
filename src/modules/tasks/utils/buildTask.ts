import type {
  ITask
} from "../types";

/**
 * 组装待办记录，编辑时保留原编号和完成状态。
 * @param item 正在编辑的待办，新建时传入 undefined。
 * @param title 待办标题，保存前去除首尾空白。
 * @param due 截止时间，空字符串表示未设置。
 * @param description Markdown 描述，空字符串可清空已有内容。
 * @returns 供存档写入的待办记录。
 */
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
