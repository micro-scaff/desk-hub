import {
  Check,
  Circle
} from "lucide-react";

import type {
  ITaskDay
} from "../../types";
import styles from "./DayMarks.module.css";

interface IMarks {
  appointment: boolean;
  due?: ITaskDay;
}

/**
 * 在日期格内标出日程和到期待办的完成情况。
 * @param props 当天的日程和待办信息。
 * @param props.appointment 当天是否有日程。
 * @param props.due 当天到期的待办及其完成数量。
 * @returns 日程标记和待办计数，无事项时返回 null。
 */
export default function DayMarks({
  appointment, due
}: IMarks): React.JSX.Element | null {
  if (!appointment && !due) {
    return null;
  }

  return (
    <span
      aria-hidden
      data-large={due && (due.pending > 99 || due.done > 99)}
      className={styles.marks}>
      {appointment && <i />}

      {due && due.pending > 0 && (
        <em className={styles.pending}>
          <Circle
            size={10}
            strokeWidth={3.5} />

          <b>
            {due.pending > 99 ? "99+" : due.pending}
          </b>
        </em>
      )}

      {due && due.done > 0 && (
        <em className={styles.done}>
          <Check
            size={12}
            strokeWidth={3} />

          <b>
            {due.done > 99 ? "99+" : due.done}
          </b>
        </em>
      )}
    </span>
  );
}
