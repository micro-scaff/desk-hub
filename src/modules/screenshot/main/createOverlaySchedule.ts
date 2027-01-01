/**
 * 调度待命浮层的创建，普通截图显示后在各屏幕之间让出主进程。
 */
import type {
  Display
} from "electron";

interface ISchedule {
  prepare: (background?: boolean) => void;
  cancel: () => void;
}

/**
 * 同一批次只遍历一次缺少窗口的屏幕，单屏失败留给下一轮按需创建。
 * @param missing 获取当前尚未预热的屏幕。
 * @param standby 为指定屏幕创建空白浮层。
 * @returns 可取消、可提升为一次补齐的预热调度。
 */
export default function createOverlaySchedule(missing: () => Display[], standby: (display: Display) => void): ISchedule {
  let scheduled: NodeJS.Immediate | undefined;

  let split = false;

  /**
   * 截图仍在使用时每轮只建一个窗口，结束后下次调度直接补齐剩余屏幕。
   * @param background 是否在当前截图显示期间逐屏预热。
   * @returns {void} 无返回值。
   */
  function prepare(background = false): void {
    if (scheduled) {
      if (!background) {
        split = false;
      }

      return;
    }

    split = background;
    let pending: Display[] | undefined;

    /**
     * 从待办屏幕中取出本轮任务，提前登记下一轮以便领取和退出时取消。
     * @returns {void} 无返回值。
     */
    function advance(): void {
      pending ??= missing();
      const batch = pending.splice(0, split ? 1 : pending.length);

      scheduled = pending.length > 0 ? setImmediate(advance) : undefined;

      for (const display of batch) {
        try {
          standby(display);
        } catch (error) {
          console.warn("截图浮层预加载失败", error);
        }
      }
    }

    scheduled = setImmediate(advance);
  }

  return {
    prepare,

    /**
     * 停止尚未开始的任务，不影响已经创建或领取的浮层。
     * @returns {void} 无返回值。
     */
    cancel(): void {
      if (!scheduled) {
        return;
      }

      clearImmediate(scheduled);
      scheduled = undefined;
    }
  };
}
