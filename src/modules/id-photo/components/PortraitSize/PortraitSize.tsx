import type {
  ReactElement
} from "react";

import type {
  IControls
} from "../../types";
import styles from "./PortraitSize.module.css";

const sizes = [
  {
    id: "one",
    label: "一寸 · 295 × 413",
    width: 295,
    height: 413
  },
  {
    id: "two",
    label: "二寸 · 413 × 579",
    width: 413,
    height: 579
  },
  {
    id: "small-two",
    label: "小二寸 · 390 × 567",
    width: 390,
    height: 567
  },
  {
    id: "original",
    label: "原始尺寸"
  },
  {
    id: "custom",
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

        <select
          value={settings.size}
          onChange={event => {
            const next = sizes.find(item => {
              return item.id === event.target.value;
            });

            if (next) {
              update({
                size: next.id,
                width: next.width ?? settings.width,
                height: next.height ?? settings.height
              });
            }
          }}>
          {sizes.map(({
            id, label
          }) => {
            return (
              <option
                key={id}
                value={id}>
                {label}
              </option>
            );
          })}
        </select>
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
