/**
 * 通过百分比输入精确调整选中遮挡的起点和尺寸。
 */
import type {
  IBox,
  IMask
} from "../../types";
import adjustMask from "../../utils/setup/adjustMask";
import message from "../../utils/message";
import styles from "./maskPanel.module.css";

const fields: Record<keyof IBox, string> = {
  x: "maskLeft",
  y: "maskTop",
  width: "maskWidth",
  height: "maskHeight"
};

/**
 * 输入框失焦时提交百分比，避免键入多位数的过程中遮挡框跳动。
 * @param props 数值编辑配置。
 * @param props.mask 当前遮挡。
 * @param props.change 更新选中区域。
 * @returns 位置和尺寸的四个输入框。
 */
export default function MaskFields({
  mask, change
}: {
  mask: IMask;
  change: (mask: IMask) => void;
}): React.JSX.Element {
  return (
    <div className={styles.fields}>
      {(Object.keys(fields) as (keyof IBox)[]).map(field => {
        const label = message(fields[field]);

        const percent = String(Math.round(mask[field] * 1000) / 10);

        return (
          <label key={field}>
            {label}

            <span>
              <input
                key={percent}
                type="number"
                aria-label={label}
                min={field === "x" || field === "y" ? 0 : 0.1}
                max={100}
                step={0.1}
                defaultValue={percent}
                onBlur={event => {
                  const input = event.currentTarget;

                  if (input.value && input.valueAsNumber !== Number(percent)) {
                    change(adjustMask(mask, field, input.valueAsNumber / 100));
                  }

                  input.value = percent;
                }} />

              <span aria-hidden>%</span>
            </span>
          </label>
        );
      })}
    </div>
  );
}
