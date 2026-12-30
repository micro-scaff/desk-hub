import type {
  ITask
} from "../types";

/**
 * 待办列表的一次状态快照。写入操作只对仍然有效的快照生效。
 */
interface ITaskSnapshot {
  items: ITask[];
  busy: boolean;
  message: string;

  /**
   * 读取失败时重新加载存档，已过期的快照不会触发重试。
   * @returns {void} 无返回值。
   */
  retry?: () => void;

  /**
   * 依据编号新增或修改待办。
   * @param item 要保存的完整待办记录。
   * @returns 是否已持久化并更新当前列表。
   */
  save: (item: ITask) => Promise<boolean>;

  /**
   * 按编号移除当前列表中的待办。
   * @param item 用户确认删除的待办。
   * @returns 是否已删除记录并更新当前列表。
   */
  remove: (item: ITask) => Promise<boolean>;
}

export type { ITaskSnapshot as default };
