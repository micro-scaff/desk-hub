/**
 * 手动选择快捷键时的输入草稿、已保存值、校验和提交操作。
 */
interface IProps {
  label: string;
  refresh: boolean;

  /**
   * 检查快捷键格式及与另一组快捷键的冲突。
   * @param value 待应用的按键组合。
   * @returns 校验失败时的提示，通过时返回空字符串。
   */
  validate: (value: string) => string;
  value: string;

  /**
   * 更新手动选键草稿。
   * @param next 新选择的按键组合。
   * @returns {void} 无返回值。
   */
  change: (next: string) => void;
  saved: string;
  busy: boolean;

  /**
   * 提交用户确认的快捷键组合。
   * @param next 待保存的按键组合。
   * @returns 是否成功保存。
   */
  save: (next: string) => Promise<boolean>;

  /**
   * 关闭手动选键面板。
   * @returns {void} 无返回值。
   */
  close: () => void;
}

export type { IProps as default };
