import type {
  JSX
} from "react";

interface IProps {
  label: string;
  value: number;
  min?: number;
  max: number;
  step?: number;
  change: (value: number) => void;
}

/**
 * 输入期间允许负号和小数点，失焦后才校验并提交一次。
 * @param props 数值输入配置。
 * @param props.label 属性名称。
 * @param props.value 当前属性值。
 * @param props.min 允许的最小值。
 * @param props.max 允许的最大值。
 * @param props.step 每次增减的步长。
 * @param props.change 提交校验后数值的回调。
 * @returns 带标签的标注属性输入框。
 */
export default function NumberField({
  label, value, min = 0, max, step = 1, change
}: IProps): JSX.Element {
  return (
    <label>
      {label}

      <input
        type="number"
        key={value}
        min={min}
        max={max}
        step={step}
        defaultValue={value}
        onBlur={event => {
          const input = event.currentTarget;

          if (input.value && input.validity.valid && input.valueAsNumber !== value) {
            change(input.valueAsNumber);
          } else {
            input.value = String(value);
          }
        }}
        onKeyDown={event => {
          if (event.nativeEvent.isComposing) {
            return;
          }

          if (event.key === "Escape") {
            event.currentTarget.value = String(value);
          }

          if (event.key === "Escape" || event.key === "Enter") {
            event.stopPropagation();
            event.currentTarget.blur();
          }
        }} />
    </label>
  );
}
