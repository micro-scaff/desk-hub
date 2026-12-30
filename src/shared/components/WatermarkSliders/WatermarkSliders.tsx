import type {
  JSX
} from "react";

import Slider from "../Slider/Slider";
import styles from "./WatermarkSliders.module.css";

interface ISliderValues {
  size: number;
  opacity: number;
  angle: number;
}

interface ISliderProps {
  values: ISliderValues;
  setValues: (values: ISliderValues) => void;
}

const sliders = [
  [
    "size",
    "大小",
    5,
    100
  ],
  [
    "opacity",
    "不透明度",
    5,
    100
  ],
  [
    "angle",
    "旋转",
    -90,
    90
  ]
] as const;

/**
 * 用滑块调整水印的尺寸、旋转和透明度。
 * @param props 水印参数配置。
 * @param props.values 当前各项参数值。
 * @param props.setValues 提交参数变化的更新函数。
 * @returns 水印样式调节控件。
 */
export default function WatermarkSliders({
  values, setValues
}: ISliderProps): JSX.Element {
  return (
    <>
      {sliders.map(([
        key,
        label,
        min,
        max
      ]) => {
        return (
          <label
            key={key}
            className={styles.slider}>
            {label}

            <Slider
              aria-label={label}
              min={min}
              max={max}
              value={values[key]}
              onChange={event => {
                return setValues({
                  ...values,
                  [key]: event.target.valueAsNumber
                });
              }} />

            <span>
              {`${values[key]}${key === "angle" ? "°" : "%"}`}
            </span>
          </label>
        );
      })}
    </>
  );
}
