import type {
  ReactElement
} from "react";

import {
  ChevronDown
} from "lucide-react";

import styles from "./DateSelect.module.css";

interface IDateSelectProps {
  unit: "年" | "月";
  values: number[];
  value: number;
  onChange: (value: number) => void;
}

export default function DateSelect({
  unit, values, value, onChange
}: IDateSelectProps): ReactElement {
  return (
    <label className={styles.dateSelect}>
      {`${value}${unit}`}
      {" "}
      <ChevronDown size={14} />

      <select
        aria-label={`${unit}份`}
        value={value}
        onChange={event => {
          return onChange(Number(event.target.value));
        }}>
        {values.map(option => {
          return (
            <option
              key={option}
              value={option}>
              {`${option}${unit}`}
            </option>
          );
        })}
      </select>
    </label>
  );
}
