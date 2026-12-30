import {
  useId
} from "react";
import type {
  JSX
} from "react";

import t from "@/i18";
import {
  Select
} from "@/shared/components";

import type {
  IToolPickerProps
} from "../../types";
import type IInk from "../../utils/drawing/IInk";
import isLine from "../../utils/drawing/isLine";
import NumberField from "./NumberField";
import styles from "./InkPanel.module.css";

const patterns = [
  {
    value: "solid",
    label: "common:solid"
  },
  {
    value: "dash",
    label: "common:dashed",
    stroke: "4 3"
  },
  {
    value: "dot",
    label: "common:dotted",
    stroke: "0.1 4"
  }
] as const;

/**
 * 显示当前标注工具的样式字段。
 * @param props 标注工具、样式数据及更新操作。
 * @returns 适用于当前工具的选项。
 */
export default function StyleFields(props: IToolPickerProps): JSX.Element {
  const {
    kind, ink, change, objects
  } = props;

  const groupId = useId();

  const name = typeof kind === "string" ? kind : "cover";

  const path = [
    "rectangle",
    "round",
    "ellipse",
    "pen"
  ].includes(name) || isLine(kind);

  const free = kind === "eraser" || kind === "marker";

  return (
    <>
      {objects.length === 1 && !isLine(kind) && (
        <NumberField
          label={t("common:rotation")}
          value={ink.angle ?? 0}
          min={-360}
          max={360}
          change={angle => {
            return change({
              angle
            });
          }} />
      )}

      {path && (
        <div
          className={styles.patterns}
          role="radiogroup"
          aria-label={t("common:lineStyle")}>
          {patterns.map(pattern => {
            const label = t(pattern.label);

            return (
              <label
                key={pattern.value}
                title={label}>
                <input
                  type="radio"
                  name={groupId}
                  value={pattern.value}
                  aria-label={label}
                  checked={(ink.dash ?? "solid") === pattern.value}
                  onChange={() => {
                    change({
                      dash: pattern.value
                    });
                  }} />

                <svg
                  viewBox="0 0 22 10"
                  aria-hidden>
                  <path
                    d="M2 5H20"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeDasharray={pattern.value === "solid" ? undefined : pattern.stroke} />
                </svg>
              </label>
            );
          })}
        </div>
      )}

      {kind === "round" && (
        <NumberField
          label={t("common:cornerRadius")}
          value={ink.radius ?? 12}
          max={999}
          change={radius => {
            return change({
              radius
            });
          }} />
      )}

      {kind === "lens" && (
        <NumberField
          label={t("common:magnification")}
          min={1}
          max={12}
          step={0.5}
          value={ink.zoom ?? 2}
          change={zoom => {
            return change({
              zoom
            });
          }} />
      )}

      {(free || kind === "mosaic" || kind === "blur") && (
        <Select
          label={t("common:effectRegion")}
          value={ink.region ?? (free ? "free" : "rectangle")}
          options={[
            {
              value: "free",
              label: t("common:freehand")
            },
            {
              value: "rectangle",
              label: t("common:rectangle")
            },
            {
              value: "ellipse",
              label: t("common:ellipse")
            },
            {
              value: "circle",
              label: t("common:circle")
            }
          ].slice(free ? 0 : 1)}
          onChange={value => {
            return change({
              region: value as IInk["region"]
            });
          }} />
      )}

      {(kind === "mosaic" || kind === "blur") && (
        <NumberField
          label={t((kind === "blur") ? "common:blurIntensity" : "common:blockSize")}
          min={1}
          max={100}
          value={ink.intensity ?? 10}
          change={intensity => {
            return change({
              intensity
            });
          }} />
      )}
    </>
  );
}
