/** 合并当次运行期间到期、延后及已处理的桌宠事务。 */
import type IDueItem from "./IDueItem";
import policy from "./policy";

interface ISnapshot {
  tasks?: readonly IDueItem[];
  calendar?: readonly IDueItem[];
  due: IDueItem[];
}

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

  private snapshot?: ISnapshot;

  private next = -Infinity;

  /**
   * 初始化到期检查起点。
   * @param startedAt 本次启动时的毫秒时间戳。
   */
  constructor(startedAt: number) {
    this.last = startedAt;
  }

  /**
   * 宿主在保存及导入时替换来源数组。来源未变且未跨过下一个期限时，
   * 只推进检查时间，保留延后、改期和禁用期间不补发的行为。
   * @param tasks 已启用的待办快照，关闭时为空。
   * @param calendar 已启用的日程快照，关闭时为空。
   * @param now 系统时间戳。
   * @param available 是否有可承载提醒的宠物。
   * @returns 当前应展示的所有事务。
   */
  pollSources(tasks: readonly IDueItem[] | undefined, calendar: readonly IDueItem[] | undefined, now: number, available: boolean): IDueItem[] {
    const cached = this.snapshot;

    if (available && cached && tasks === cached.tasks && calendar === cached.calendar && now >= this.last && now < this.next) {
      this.last = now;

      return cached.due;
    }

    if (!available) {
      return this.poll([], now, false);
    }

    const items = tasks && calendar ? [
      ...tasks,
      ...calendar
    ] : tasks ?? calendar ?? [];

    const due = this.poll(items, now, true);

    this.snapshot = {
      tasks,
      calendar,
      due
    };

    return due;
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

    this.snapshot = undefined;
    this.next = Infinity;
    this.last = Math.max(this.last, now);

    if (!available) {
      this.waiting.clear();

      return [];
    }

    // 常态无待展示事项时，仅对本轮新到期的项目分配键。
    const pending = new Set(this.waiting.keys());

    const due = items.filter(item => {
      if (item.at > now) {
        this.next = Math.min(this.next, item.at);

        // 时钟回拨后，已延后的事项可能暂时回到原期限之前。原编号和时间都匹配才保留。
        if (pending.size > 0 && item.at <= previous) {
          pending.delete(key(item));
        }

        return false;
      }

      if (pending.size === 0 && item.at <= previous) {
        return false;
      }

      const id = key(item);

      pending.delete(id);

      if (item.at > previous) {
        this.waiting.set(id, item.at);
      }

      const deadline = this.waiting.get(id) ?? Infinity;

      if (deadline > now) {
        this.next = Math.min(this.next, deadline);
      }

      return deadline <= now;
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
    this.snapshot = undefined;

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
