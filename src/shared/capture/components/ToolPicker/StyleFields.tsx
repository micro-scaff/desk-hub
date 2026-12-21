import {
  useId
} from "react";
import type {
  JSX
} from "react";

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
    label: "实线"
  },
  {
    value: "dash",
    label: "虚线",
    stroke: "4 3"
  },
  {
    value: "dot",
    label: "点线",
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
          label="旋转°"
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
          aria-label="线型">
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
          label="圆角"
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
          label="倍率"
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
          label="作用区域"
          value={ink.region ?? (free ? "free" : "rectangle")}
          options={[
            {
              value: "free",
              label: "自由笔触"
            },
            {
              value: "rectangle",
              label: "矩形"
            },
            {
              value: "ellipse",
              label: "椭圆"
            },
            {
              value: "circle",
              label: "正圆"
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
          label={kind === "blur" ? "模糊强度" : "色块尺寸"}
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
