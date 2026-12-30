import type {
  ReactElement
} from "react";

import t from "@/i18";
import Slider from "@/shared/components/Slider/Slider";

import type {
  IControls
} from "../../types";
import styles from "./PortraitAdjust.module.css";

const fields = [
  [
    "scale",
    "id-photo:zoom",
    40,
    300
  ],
  [
    "x",
    "id-photo:horizontal",
    -70,
    70
  ],
  [
    "y",
    "id-photo:vertical",
    -70,
    70
  ]
] as const;

/**
 * 调整人像的缩放比例与水平、垂直位置。
 * @param props 当前构图参数与更新回调。
 * @returns 构图滑块与重置按钮。
 */
export default function PortraitAdjust(props: IControls): ReactElement {
  const {
    settings, update
  } = props;

  return (
    <div className={styles.group}>
      <div className={styles.heading}>
        <strong>
          {t("id-photo:adjustComposition")}
        </strong>

        <button
          type="button"
          onClick={() => {
            update({
              scale: 100,
              x: 0,
              y: 0
            });
          }}>
          {t("id-photo:reset")}
        </button>
      </div>

      {fields.map(([
        key,
        label,
        min,
        max
      ]) => {
        return (
          <label key={key}>
            <span>
              {t(label)}
            </span>

            <Slider
              aria-label={t(label)}
              min={min}
              max={max}
              value={settings[key]}
              onChange={event => {
                update({
                  [key]: event.target.valueAsNumber
                });
              }} />

            <span>
              {`${settings[key]}%`}
            </span>
          </label>
        );
      })}
    </div>
  );
}
