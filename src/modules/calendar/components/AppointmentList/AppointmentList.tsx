import type {
  ReactElement
} from "react";

import {
  CalendarDays,
  Pencil,
  Trash2
} from "lucide-react";

import type {
  IAppointment,
  IEditor
} from "../../services/appointments";
import calendar from "../../calendar.module.css";
import styles from "./AppointmentList.module.css";

interface IListProps {
  items: IAppointment[];
  open: (editor: IEditor) => void;
}

export function AppointmentList({
  items, open
}: IListProps): ReactElement {
  if (items.length === 0) {
    return (
      <div className={calendar.empty}>
        <CalendarDays
          size={29}
          strokeWidth={1.5} />
        当天暂无日程
      </div>
    );
  }

  return (
    <ul className={styles.items}>
      {items.map(item => {
        return (
          <li key={item.id}>
            <div>
              <time dateTime={item.time || item.date}>
                {item.time || "全天"}
              </time>

              <p>
                {item.title}
              </p>
            </div>

            <button
              className={calendar.icon}
              title="编辑日程"
              aria-label={`编辑日程 ${item.title}`}
              onClick={() => {
                return open({
                  action: "edit",
                  item
                });
              }}>
              <Pencil size={15} />
            </button>

            <button
              className={calendar.icon}
              title="删除日程"
              aria-label={`删除日程 ${item.title}`}
              onClick={() => {
                return open({
                  action: "delete",
                  item
                });
              }}>
              <Trash2 size={15} />
            </button>
          </li>
        );
      })}
    </ul>
  );
}
