/** DeadlineCalendar 的组件参数。 */
interface IProps {
  value: string;
  now: number;
  change: (day: string) => void;
}

export type { IProps as default };
