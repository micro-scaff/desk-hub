import type {
  ReactElement
} from "react";

import {
  Select
} from "@/shared/components";

import type {
  IControls
} from "../../types";
import styles from "./PortraitSize.module.css";

const sizes = [
  {
    value: "one",
    label: "一寸 · 295 × 413",
    width: 295,
    height: 413
  },
  {
    value: "two",
    label: "二寸 · 413 × 579",
    width: 413,
    height: 579
  },
  {
    value: "small-two",
    label: "小二寸 · 390 × 567",
    width: 390,
    height: 567
  },
  {
    value: "original",
    label: "原始尺寸"
  },
  {
    value: "custom",
    label: "自定义像素"
  }
];

export default function PortraitSize({
  settings, update
}: IControls): ReactElement {
  return (
    <div className={styles.wrap}>
      <label>
        <span>照片尺寸</span>

        <Select
          label="照片尺寸"
          value={settings.size}
          options={sizes}
          onChange={value => {
            const next = sizes.find(item => {
              return item.value === value;
            });

            if (next) {
              update({
                size: next.value,
                width: next.width ?? settings.width,
                height: next.height ?? settings.height
              });
            }
          }} />
      </label>

      {settings.size === "custom" && (
        <div className={styles.fields}>
          {([
            "width",
            "height"
          ] as const).map(key => {
            return (
              <label key={key}>
                <span>
                  {key === "width" ? "宽度 px" : "高度 px"}
                </span>

                <input
                  type="number"
                  min={32}
                  max={4096}
                  value={settings[key] || ""}
                  onChange={event => {
                    update({
                      [key]: event.target.valueAsNumber || 0
                    });
                  }} />
              </label>
            );
          })}
        </div>
      )}
    </div>
  );
}
