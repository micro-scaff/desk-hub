/**
 * 单个截图操作的录制配置和所有已用组合对应的操作名。
 */
interface IProps {
  shortcut: string;
  standard: string;
  label: string;
  tip: string;
  taken: Map<string, string>;
  local: boolean;
  busy: boolean;

  /**
   * 保存录制或手动选择的快捷键。
   * @param next 需要应用的组合键。
   * @returns 快捷键是否保存成功。
   */
  save: (next: string) => Promise<boolean>;
}

export type { IProps as default };
