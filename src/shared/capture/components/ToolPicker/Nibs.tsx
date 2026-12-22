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
