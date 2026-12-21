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

/** 输入期间允许负号和小数点，失焦后才校验并提交一次。 */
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
