import nextTurns from "./nextTurns";

interface IItem {
  id: string;
  turns?: number;
}

/**
 * 按条目编号旋转，未指定编号则处理全部。零表示复位。
 * @param items 原始队列
 * @param step 顺时针直角数
 * @param id 指定条目编号
 * @returns 不改变文件与顺序的新队列
 */
export default function rotateItems<T extends IItem>(items: T[], step: number, id?: string): T[] {
  return items.map(item => {
    return id !== undefined && item.id !== id ? item : {
      ...item,
      turns: nextTurns(item.turns, step)
    };
  });
}
