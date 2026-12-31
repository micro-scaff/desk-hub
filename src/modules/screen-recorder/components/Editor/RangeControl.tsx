import {
  Slider
} from "@/shared/components";

import styles from "./fields.module.css";

interface IProps {
  label: string;
  value: number;
  min?: number;
  max: number;
  unit?: string;
  update: (value:number) => void;
}

/**
 * 在滑块旁显示参数值及单位，支持方向键精调。
 * @param props 滑块参数。
 * @param props.label 调节项名称。
 * @param props.value 当前值。
 * @param props.min 最小值。
 * @param props.max 最大值。
 * @param props.unit 单位。
 * @param props.update 更新回调。
 * @returns 带当前值的调节项。
 */
export default function RangeControl({
  label, value, min = 0, max, unit = "", update
}:IProps): React.JSX.Element {
  return (
    <label className={styles.slider}>
      {label}

      <Slider
        aria-label={label}
        min={min}
        max={max}
        value={Math.round(value)}
        onChange={event => {
          update(event.target.valueAsNumber);
        }} />

      <span>
        {Math.round(value)}
        {unit}
      </span>
    </label>
  );
}
