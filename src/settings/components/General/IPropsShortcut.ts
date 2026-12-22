/** Shortcut 的组件参数。 */
interface IProps {
  shortcut: string;
  other: string;
  refresh?: boolean;
  screenshot: boolean;
  busy: boolean;
  save: (next: string) => Promise<boolean>;
}

export type { IProps as default };
