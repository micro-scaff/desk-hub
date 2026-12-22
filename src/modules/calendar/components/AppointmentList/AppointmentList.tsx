import type {
  ReactElement
} from "react";

import {
  CalendarDays,
  Pencil,
  Plus,
  Trash2
} from "lucide-react";

import t from "@/i18";
import markdownSummary from "@/shared/markdown/utils/markdownSummary";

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

        {t("calendar:noEventsForThisDay")}

        <button
          className={styles.create}
          onClick={() => {
            open(newAppointment(date));
          }}>
          <Plus
            size={15}
            aria-hidden />

          {t("calendar:addEvent")}
        </button>
      </div>
    );
  }

  return (
    <ul className={styles.items}>
      {items.map(item => {
        return (
          <li key={item.id}>
            <button
              type="button"
              className={styles.open}
              aria-label={t("calendar:viewEvent", {
                value1: String(item.title)
              })}
              onClick={() => {
                open({
                  action: "edit",
                  item,
                  preview: Boolean(item.subtitle?.trim())
                });
              }}>
              <time dateTime={item.time || item.date}>
                {item.time || t("calendar:allDay")}
              </time>

              <strong>
                {item.title}
              </strong>

              {item.subtitle?.trim() && (
                <span>
                  {markdownSummary(item.subtitle)}
                </span>
              )}
            </button>

            <button
              className={calendar.icon}
              title={t("calendar:editEvent")}
              aria-label={t("calendar:editEvent2", {
                value1: String(item.title)
              })}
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
              title={t("calendar:deleteEvent")}
              aria-label={t("calendar:deleteEvent2", {
                value1: String(item.title)
              })}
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
