/** 判断两次事务提醒是否仍指向相同的一组到期事件。 */
import type IDueItem from "./IDueItem";

/**
 * 来源、顺序、编号和到期时间决定操作目标。隐私选项或标题变化不会重新计时。
 * @param previous 已下发给前端的提醒，可包含隐藏后的标题。
 * @param next 当前待提醒的事务。
 * @returns 是否可复用之前的操作令牌。
 */
export default function sameAgenda(previous: readonly IDueItem[], next: readonly IDueItem[]): boolean {
  return previous === next || (previous.length === next.length && previous.every((item, index) => {
    const other = next[index];

    return item.id === other.id && item.type === other.type && item.at === other.at;
  }));
}
