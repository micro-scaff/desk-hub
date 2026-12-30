import type {
  ITask
} from "../types";

/**
 * 优先显示未完成的待办，同组按截止时间排列。
 * @param items 待排序的待办记录。
 * @returns 排序后的新列表，无截止时间的同组记录保持原顺序。
 */
export default function sortTasks(items: ITask[]): ITask[] {
  return items.toSorted((a, b) => {
    if (a.done !== b.done) {
      return a.done ? 1 : -1;
    }

    if (!a.due || !b.due) {
      return Number(!a.due) - Number(!b.due);
    }

    return Date.parse(a.due) - Date.parse(b.due);
  });
}
