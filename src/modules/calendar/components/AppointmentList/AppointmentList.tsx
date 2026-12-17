import type {
  ReactElement
} from "react";

import {
  CalendarDays,
  Pencil,
  Plus,
  Trash2
} from "lucide-react";

import {
  newAppointment
} from "../../services";
import type {
  IAppointment,
  IEditor
} from "../../types";
import calendar from "../../calendar.module.css";
import styles from "./AppointmentList.module.css";

interface IListProps {
  date: string;
  items: IAppointment[];
  open: (editor: IEditor) => void;
}

export default function AppointmentList({
  date, items, open
}: IListProps): ReactElement {
  if (items.length === 0) {
    return (
      <div className={calendar.empty}>
        <CalendarDays
          size={26}
          strokeWidth={1.6}
          aria-hidden />
        当天暂无日程

        <button
          className={styles.create}
          onClick={() => {
            open(newAppointment(date));
          }}>
          <Plus
            size={15}
            aria-hidden />
          添加日程
        </button>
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
              <Pencil
                size={15}
                aria-hidden />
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
              <Trash2
                size={15}
                aria-hidden />
            </button>
          </li>
        );
      })}
    </ul>
  );
}
