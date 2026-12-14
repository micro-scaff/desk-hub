import type {
  ReactElement
} from "react";

import {
  dateRange,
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
      <label>
        <span>标题</span>

        <input
          autoFocus
          required
          maxLength={titleLimit}
          placeholder="输入日程标题"
          value={draft.title}
          onChange={event => {
            return setDraft({
              ...draft,
              title: event.target.value
            });
          }} />
      </label>

      <label>
        <span>日期</span>

        <input
          type="date"
          required
          min={dateRange.min}
          max={dateRange.max}
          value={draft.date}
          onChange={event => {
            return setDraft({
              ...draft,
              date: event.target.value
            });
          }} />
      </label>

      <label className={styles.allDay}>
        <input
          type="checkbox"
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

        <span>全天</span>
      </label>

      {!allDay && (
        <label>
          <span>时间</span>

          <input
            type="time"
            required
            value={draft.time}
            onChange={event => {
              return setDraft({
                ...draft,
                time: event.target.value
              });
            }} />
        </label>
      )}
    </fieldset>
  );
}
