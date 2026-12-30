import type ITaskSnapshot from "./ITaskSnapshot";

/**
 * 供日历和待办页面订阅任务变化、读取当前或停用状态的接口。
 */
interface ITaskStore {

  /**
   * 监听待办列表、忙碌状态和错误提示的变化。
   * @param notify 状态更新后提醒调用方重新读取快照的回调。
   * @returns 用于解除本次监听的函数。
   */
  subscribe: (notify: () => void) => () => void;

  /**
   * 获取已启用待办时的共享状态。
   * @returns 最近的列表及操作，状态未变化时保持同一引用。
   */
  getSnapshot: () => ITaskSnapshot;

  /**
   * 为停用待办的调用方提供独立状态。
   * @returns 不包含已加载事项的固定空快照。
   */
  getDisabledSnapshot: () => ITaskSnapshot;
}

export type { ITaskStore as default };
