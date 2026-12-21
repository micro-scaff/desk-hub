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
import NumberField from "./NumberField";

export default function ArrowFields({
  kind, ink, change
}: IToolPickerProps): JSX.Element {
  const direction = ink.direction ?? (kind === "arrow" ? "end" : "none");

  return (
    <>
      <Select
        label="箭头方向"
        value={direction}
        options={[
          {
            value: "none",
            label: "无箭头"
          },
          {
            value: "end",
            label: "单向"
          },
          {
            value: "start",
            label: "反向"
          },
          {
            value: "both",
            label: "双向"
          }
        ]}
        onChange={value => {
          return change({
            direction: value as IInk["direction"]
          });
        }} />

      {direction !== "none" && (
        <>
          <Select
            label="箭头样式"
            value={ink.head ?? "open"}
            options={[
              {
                value: "open",
                label: "开放式"
              },
              {
                value: "filled",
                label: "实心三角"
              },
              {
                value: "outline",
                label: "空心三角"
              }
            ]}
            onChange={value => {
              return change({
                head: value as IInk["head"]
              });
            }} />

          <NumberField
            label="箭头大小"
            min={1}
            max={30}
            value={ink.arrowSize ?? 5}
            change={arrowSize => {
              return change({
                arrowSize
              });
            }} />
        </>
      )}
    </>
  );
}
