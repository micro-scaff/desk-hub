import type {
  ReactElement
} from "react";

import {
  Segments,
  Slider
} from "@/shared/components";

import type {
  IFilterProps
} from "../../types";

const inks = [
  {
    value: "",
    label: "保留原色"
  },
  {
    value: "#101010",
    label: "黑色"
  },
  {
    value: "#113c91",
    label: "蓝色"
  }
];

export default function SignatureOptions({
  options, update
}: IFilterProps): ReactElement {
  return (
    <>
      <label>
        {`提取阈值 · ${options.threshold}`}

        <Slider
          min={30}
          max={255}
          value={options.threshold}
          onChange={event => {
            update({
              ...options,
              threshold: event.target.valueAsNumber
            });
          }} />
      </label>

      <p>笔画太淡时调高阈值，背景有杂点时调低阈值。</p>

      <Segments
        label="笔迹颜色"
        value={options.ink}
        options={inks}
        onChange={ink => {
          update({
            ...options,
            ink
          });
        }} />

      <label>
        <input
          type="checkbox"
          checked={options.trim}
          onChange={event => {
            update({
              ...options,
              trim: event.target.checked
            });
          }} />

        <span>自动裁去周围空白</span>
      </label>

      <p>棋盘格表示透明区域，导出为透明 PNG。</p>
    </>
  );
}
