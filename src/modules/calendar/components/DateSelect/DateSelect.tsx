import type {
  ReactElement
} from "react";

import t from "@/i18";
import {
  Select
} from "@/shared/components";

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
    <Select
      className={styles.dateSelect}
      label={t((unit === "年") ? "calendar:yearSelector" : "calendar:monthSelector")}
      value={value}
      onChange={next => {
        onChange(Number(next));
      }}
      options={values.map(option => {
        return {
          value: option,
          label: t((unit === "年") ? "calendar:yearValue" : "calendar:monthValue", {
            value1: option
          })
        };
      })} />
  );
}
