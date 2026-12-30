import type {
  ReactElement
} from "react";

import {
  CalendarDays
} from "lucide-react";

import t from "@/i18";
import {
  TimeField
} from "@/shared/components";

import {
  titleLimit
} from "../../utils";
import type {
  IAppointment
} from "../../types";
import styles from "./AppointmentFields.module.css";

interface IFieldsProps {
  draft: IAppointment;
  setDraft: (draft: IAppointment) => void;
  allDay: boolean;
  setAllDay: (value: boolean) => void;
  date: string;
  saving: boolean;
}

/**
 * 编辑日程标题、日期和时间。
 * @param props 日程草稿、全天状态及字段更新操作。
 * @returns 日程基础字段。
 */
export default function AppointmentFields(props: IFieldsProps): ReactElement {
  const {
    draft, setDraft, allDay, setAllDay, date, saving
  } = props;

  return (
    <fieldset
      className={styles.fields}
      disabled={saving}>
      <label className={styles.title}>
        <input
          autoFocus
          aria-label={t("calendar:title")}
          required
          maxLength={titleLimit}
          placeholder={t("calendar:enterEventTitle")}
          value={draft.title}
          onChange={event => {
            setDraft({
              ...draft,
              title: event.target.value
            });
          }} />
      </label>

      <div className={styles.date}>
        <time
          dateTime={date}
          aria-live="polite">
          <CalendarDays
            size={16}
            aria-hidden />

          {date}
        </time>

        <label className={styles.allDay}>
          <span>
            {t("calendar:allDay")}
          </span>

          <input
            type="checkbox"
            role="switch"
            checked={allDay}
            onChange={event => {
              setAllDay(event.target.checked);

              if (!draft.time) {
                setDraft({
                  ...draft,
                  time: "09:00"
                });
              }
            }} />
        </label>

        {!allDay && (
          <TimeField
            label={t("calendar:eventTime")}
            value={draft.time}
            disabled={saving}
            onChange={time => {
              setDraft({
                ...draft,
                time
              });
            }} />
        )}
      </div>
    </fieldset>
  );
}
