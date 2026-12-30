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

/**
 * 按当前语言展示可选的年份或月份。
 * @param props 日期单位、可选数值及选择回调。
 * @param props.unit 显示年份或月份。
 * @param props.values 允许选择的年份或月份数值。
 * @param props.value 当前选中的数值。
 * @param props.onChange 选择新数值时触发的回调。
 * @returns 带年或月标签的下拉选择器。
 */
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
