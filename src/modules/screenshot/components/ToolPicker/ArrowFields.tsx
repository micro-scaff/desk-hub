import type {
  JSX
} from "react";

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
      <select
        aria-label="箭头方向"
        value={direction}
        onChange={e => {
          return change({
            direction: e.target.value as IInk["direction"]
          });
        }}>
        <option value="none">无箭头</option>
        <option value="end">单向</option>
        <option value="start">反向</option>
        <option value="both">双向</option>
      </select>

      {direction !== "none" && (
        <>
          <select
            aria-label="箭头样式"
            value={ink.head ?? "open"}
            onChange={e => {
              return change({
                head: e.target.value as IInk["head"]
              });
            }}>
            <option value="open">开放式</option>
            <option value="filled">实心三角</option>
            <option value="outline">空心三角</option>
          </select>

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
