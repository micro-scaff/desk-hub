import type {
  ReactElement
} from "react";

import t from "@/i18";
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
    label: t("id-photo:1Inch295413"),
    width: 295,
    height: 413
  },
  {
    value: "two",
    label: t("id-photo:2Inch413579"),
    width: 413,
    height: 579
  },
  {
    value: "small-two",
    label: t("id-photo:small2Inch390567"),
    width: 390,
    height: 567
  },
  {
    value: "original",
    label: t("id-photo:originalSize")
  },
  {
    value: "custom",
    label: t("id-photo:customPixels")
  }
];

export default function PortraitSize({
  settings, update
}: IControls): ReactElement {
  return (
    <div className={styles.wrap}>
      <label>
        <span>
          {t("id-photo:photoSize")}
        </span>

        <Select
          label={t("id-photo:photoSize")}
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
                  {t((key === "width") ? "id-photo:widthPx" : "id-photo:heightPx")}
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
