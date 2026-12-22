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
    label: t("common:solid")
  },
  {
    value: "dash",
    label: t("common:dashed"),
    stroke: "4 3"
  },
  {
    value: "dot",
    label: t("common:dotted"),
    stroke: "0.1 4"
  }
] as const;

export default function StyleFields({
  kind, ink, change, objects
}: IToolPickerProps): JSX.Element {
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
            return (
              <label
                key={pattern.value}
                title={pattern.label}>
                <input
                  type="radio"
                  name={groupId}
                  value={pattern.value}
                  aria-label={pattern.label}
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
