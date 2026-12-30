/**
 * 截止日期月历的当前值、本地时间戳和日期选择回调。
 */
interface IProps {
  value: string;
  now: number;

  /**
   * 通过日历按钮或键盘选中日期后更新截止日期草稿。
   * @param day 选中的本地日期，格式为 YYYY-MM-DD。
   * @returns {void} 无返回值。
   */
  change: (day: string) => void;
}

export type { IProps as default };
