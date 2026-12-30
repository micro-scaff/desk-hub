/**
 * 颜色编辑器的初始色值及确认选色时的提交回调。
 */
interface IProps {
  value: string;

  /**
   * 提交颜色编辑器中已确认的颜色。
   * @param color 带井号的六位十六进制色值。
   * @returns {void} 无返回值。
   */
  apply: (color: string) => void;
}

export type { IProps as default };
