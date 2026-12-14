import type {
  ITask
} from "../types";

/** 未完成优先，同组按截止时间排序，无截止时间保持用户原始顺序。 */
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
