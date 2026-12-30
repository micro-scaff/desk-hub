/**
 * 序号输入保留文本，允许用户在编辑数字的过程中短暂清空输入框。
 */
interface IRenameRule {
  base: string;
  prefix: string;
  suffix: string;
  find: string;
  replacement: string;
  numbered: boolean;
  start: string;
  digits: string;
}

export type { IRenameRule as default };
