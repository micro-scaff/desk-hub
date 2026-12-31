import {
  useState
} from "react";

import t from "@/i18";

import styles from "../fields.module.css";

interface IProps {
  label: string;
  value: number;
  max: number;
  min?: number;
  onChange: (seconds: number) => void;
}

/**
 * 允许逐字输入小数秒，回车或失去焦点后提交，越界值限制在可用区间。
 * @param props 时间字段参数。
 * @param props.label 时间含义。
 * @param props.value 当前秒数。
 * @param props.max 最大秒数。
 * @param props.min 最小秒数。
 * @param props.onChange 提交有效值。
 * @returns 以秒为单位的时间编辑框。
 */
export default function TimeField({
  label, value, max, min = 0, onChange
}: IProps): React.JSX.Element {
  const [
    text,
    setText
  ] = useState<string>();

  return (
    <label className={styles.field}>
      {`${label} · ${t("recorder:editSeconds")}`}

      <input
        type="number"
        min={min}
        max={max}
        step={0.01}
        value={text ?? Number(value.toFixed(3))}
        onChange={event => {
          setText(event.target.value);
        }}
        onKeyDown={event => {
          if (event.key === "Enter") {
            event.currentTarget.blur();
          } else if (event.key === "Escape") {
            setText(undefined);
          }
        }}
        onBlur={() => {
          if (text && Number.isFinite(Number(text))) {
            const seconds = Number(text);

            onChange(Math.max(min, Math.min(max, seconds)));
          }

          setText(undefined);
        }} />
    </label>
  );
}
