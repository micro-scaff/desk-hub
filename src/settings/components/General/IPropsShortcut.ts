/**
 * 截图与刷新快捷键的录制配置，含冲突检查所需的另一组按键。
 */
interface IProps {
  shortcut: string;
  other: string;
  refresh?: boolean;
  screenshot: boolean;
  busy: boolean;

  /**
   * 保存录制或手动选择的截图或刷新快捷键。
   * @param next 需要应用的组合键。
   * @returns 快捷键是否保存成功。
   */
  save: (next: string) => Promise<boolean>;
}

export type { IProps as default };
