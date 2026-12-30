import type {
  JSX
} from "react";

import t from "@/i18";

import type {
  IToolPickerProps
} from "../../types";
import {
  clamp
} from "../../utils/geometry";
import WheelButton from "./WheelButton";
import styles from "./InkPanel.module.css";

/**
 * 选择或调整常用笔尖粗细并保存预设。
 * @param props 笔尖预设与画笔配置。
 * @param props.prefs 当前绘图偏好。
 * @param props.savePrefs 保存笔尖预设的回调。
 * @param props.change 修改画笔粗细的回调。
 * @param props.ink 当前画笔样式。
 * @returns 笔尖粗细选择控件。
 */
export default function Nibs({
  prefs, savePrefs, change, ink
}: IToolPickerProps): JSX.Element {
  return (
    <div className={styles.nibs}>
      {prefs.nibs.map((width, index) => {
        const label = `笔尖 ${index + 1} · ${width} px`;

        const size = Math.min(16, width + 2);

        return (
          <WheelButton
            key={label}
            title={t("common:scrollToAdjustThickness", {
              value1: label
            })}
            aria-label={label}
            aria-pressed={width === ink.lineWidth}
            onClick={() => {
              return change({
                lineWidth: width
              });
            }}
            onStep={step => {
              const value = clamp(width + step * 0.5, 0.5, 80);

              savePrefs({
                nibs: prefs.nibs.map((v, i) => {
                  return index === i ? value : v;
                })
              });
              change({
                lineWidth: value
              });
            }}>
            <span
              style={{
                width: size,
                height: size
              }} />
          </WheelButton>
        );
      })}
    </div>
  );
}
