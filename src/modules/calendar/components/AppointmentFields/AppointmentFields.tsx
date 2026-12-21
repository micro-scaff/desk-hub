import type {
  ReactElement
} from "react";

import {
  CalendarDays
} from "lucide-react";

import TimeField from "@/shared/components/TimeField/TimeField";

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
  saving: boolean;
}

export default function AppointmentFields({
  draft, setDraft, allDay, setAllDay, saving
}: IFieldsProps): ReactElement {
  return (
    <fieldset
      className={styles.fields}
      disabled={saving}>
      <label className={styles.title}>
        <span>标题</span>

        <input
          autoFocus
          required
          maxLength={titleLimit}
          placeholder="输入日程标题"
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
          dateTime={draft.date}
          aria-live="polite">
          <CalendarDays
            size={16}
            aria-hidden />

          {draft.date}
        </time>

        <span>在左侧月历中选择日期</span>
      </div>

      <label className={styles.allDay}>
        <span>全天</span>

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
          label="日程时间"
          value={draft.time}
          disabled={saving}
          onChange={time => {
            setDraft({
              ...draft,
              time
            });
          }} />
      )}
    </fieldset>
  );
}
