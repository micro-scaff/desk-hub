/** 控制奶糖调试部件的原生滑杆，保留键盘微调和无障碍数值提示。 */
import type {
  ChangeEventHandler,
  CSSProperties
} from "react";

import styles from "./Slider.module.css";

interface IProps {
  min: number;
  max: number;
  value: number;
  step?: number;
  "aria-label"?: string;
  onChange: ChangeEventHandler<HTMLInputElement>;
}

/**
 * 用真实取值范围计算轨道填充，保留方向键与表单语义。
 * @param props 原生滑块属性和取值范围。
 * @param props.min 允许的最小值。
 * @param props.max 允许的最大值。
 * @param props.value 当前数值。
 * @returns 按当前比例填充轨道的滑块。
 */
export default function Slider({
  min, max, value, ...props
}: IProps): React.JSX.Element {
  const fraction = max > min ? Math.max(0, Math.min(1, (value - min) / (max - min))) : 0;

  return (
    <input
      {...props}
      className={styles.slider}
      type="range"
      min={min}
      max={max}
      value={value}
      style={{
        "--fill": `${fraction * 100}%`
      } as CSSProperties} />
  );
}
