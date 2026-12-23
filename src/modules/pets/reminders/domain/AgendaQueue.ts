import type IDueItem from "./IDueItem";
import policy from "./policy";

/**
 * 事项改期后是新的到期事件，不能复用上次延后的截止时间。
 * @param item 到期记录。
 * @returns 由类型、时间和原编号组成的键。
 */
function key(item: IDueItem): string {
  return `${item.type}:${item.at}:${item.id}`;
}

/**
 * 单个运行期内合并待提醒事件。首次检查从启动时间向前推进，不回放历史。
 */
class AgendaQueue {
  private last: number;

  private waiting = new Map<string, number>();

  /**
   * 初始化到期检查起点。
   * @param startedAt 本次启动时的毫秒时间戳。
   */
  constructor(startedAt: number) {
    this.last = startedAt;
  }

  /**
   * 删除已失效和已改期的事项，更新仍有效事项的标题。
   * @param items 当前可提醒的原始事项。
   * @param now 系统时间戳。
   * @param available 是否有承载气泡的宠物，暂时隐藏仍视为有承载。
   * @returns 当前应展示的所有事务。
   */
  poll(items: readonly IDueItem[], now: number, available: boolean): IDueItem[] {
    const previous = this.last;

    this.last = Math.max(this.last, now);

    if (!available) {
      this.waiting.clear();

      return [];
    }

    // 常态无待展示事项时，仅对本轮新到期的项目分配键。
    const pending = new Set(this.waiting.keys());

    const due = items.filter(item => {
      if (item.at > now || (pending.size === 0 && item.at <= previous)) {
        return false;
      }

      const id = key(item);

      pending.delete(id);

      if (item.at > previous) {
        this.waiting.set(id, item.at);
      }

      return (this.waiting.get(id) ?? Infinity) <= now;
    });

    for (const id of pending) {
      this.waiting.delete(id);
    }

    return due;
  }

  /**
   * 确认一次实际显示过的快照，后续新到期事项不受旧点击影响。
   * @param items 气泡中已展示的事项。
   * @param now 操作时间戳。
   * @param later 是否延后。
   * @returns {void} 无返回值。
   */
  decide(items: IDueItem[], now: number, later: boolean): void {
    for (const item of items) {
      if (later) {
        this.waiting.set(key(item), now + policy.laterMs);
      } else {
        this.waiting.delete(key(item));
      }
    }
  }
}

export default AgendaQueue;
