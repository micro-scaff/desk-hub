import type {
  JSX
} from "react";

import type {
  IToolPickerProps
} from "../../types";
import type IInk from "../../utils/drawing/IInk";
import isLine from "../../utils/drawing/isLine";
import NumberField from "./NumberField";

export default function StyleFields({
  kind, ink, change, objects
}: IToolPickerProps): JSX.Element {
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
        <select
          aria-label="线型"
          value={ink.dash ?? "solid"}
          onChange={e => {
            return change({
              dash: e.target.value as IInk["dash"]
            });
          }}>
          <option value="solid">实线</option>
          <option value="dash">虚线</option>
          <option value="dot">点线</option>
        </select>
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
        <select
          aria-label="作用区域"
          value={ink.region ?? (free ? "free" : "rectangle")}
          onChange={e => {
            return change({
              region: e.target.value as IInk["region"]
            });
          }}>
          {free && <option value="free">自由笔触</option>}
          <option value="rectangle">矩形</option>
          <option value="ellipse">椭圆</option>
          <option value="circle">正圆</option>
        </select>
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
