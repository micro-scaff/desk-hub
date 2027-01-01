/** 在搜索或筛选变化时计算待办计数和列表，时钟刷新可以复用结果。 */
import type {
  ITask
} from "../types";
import sortTasks from "./sortTasks";

interface ISelection {
  total: number;
  done: number;
  visible: ITask[];
}

/**
 * 统计所有命中项，并按当前状态筛选后排序。
 * @param items 全部待办。
 * @param keyword 已去空白、转小写的搜索词。
 * @param filter 全部、已完成或待完成。
 * @returns 搜索命中总数、已完成数和当前筛选对应的有序列表。
 */
export default function taskSelection(items: ITask[], keyword: string, filter: string): ISelection {
  let total = 0;

  let done = 0;

  const matches = items.filter(item => {
    if (keyword && !item.title.toLowerCase().includes(keyword) && !item.description?.toLowerCase().includes(keyword)) {
      return false;
    }

    total++;
    done += Number(item.done);

    return filter === "全部" || filter === (item.done ? "已完成" : "待完成");
  });

  return {
    total,
    done,
    visible: sortTasks(matches)
  };
}
