/** ManualShortcut 的组件参数。 */
interface IProps {
  label: string;
  refresh: boolean;
  validate: (value: string) => string;
  value: string;
  change: (next: string) => void;
  saved: string;
  busy: boolean;
  save: (next: string) => Promise<boolean>;
  close: () => void;
}

export type { IProps as default };
