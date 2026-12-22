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
    "缩放",
    40,
    300
  ],
  [
    "x",
    "水平",
    -70,
    70
  ],
  [
    "y",
    "垂直",
    -70,
    70
  ]
] as const;

export default function PortraitAdjust({
  settings, update
}: IControls): ReactElement {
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
              {label}
            </span>

            <Slider
              aria-label={label}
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
