import type {
  ReactElement
} from "react";

import {
  RotateCw
} from "lucide-react";

import type {
  IFilterProps
} from "../../types";

export default function ScanOptions({
  options, update
}: IFilterProps): ReactElement {
  return (
    <>
      <h2>文稿增强</h2>

      <label>
        <span>输出模式</span>

        <select
          value={options.binary ? "mono" : "gray"}
          onChange={event => {
            update({
              ...options,
              binary: event.target.value === "mono"
            });
          }}>
          <option value="gray">增强灰度</option>
          <option value="mono">纯黑白</option>
        </select>
      </label>

      <label>
        {`去阴影和对比度 · ${options.strength}%`}

        <input
          type="range"
          min={0}
          max={100}
          value={options.strength}
          onChange={event => {
            update({
              ...options,
              strength: event.target.valueAsNumber
            });
          }} />
      </label>

      <label>
        <input
          type="checkbox"
          checked={options.auto}
          onChange={event => {
            update({
              ...options,
              auto: event.target.checked
            });
          }} />

        <span>自动纠正文字倾斜</span>
      </label>

      <label>
        {`手动微调 · ${options.angle}°`}

        <input
          type="range"
          min={-15}
          max={15}
          step={0.25}
          value={options.angle}
          onChange={event => {
            update({
              ...options,
              angle: event.target.valueAsNumber
            });
          }} />
      </label>

      <button
        className="btn"
        type="button"
        onClick={() => {
          update({
            ...options,
            turns: (options.turns + 1) % 4
          });
        }}>
        <RotateCw />
        顺时针旋转 90°
      </button>

      <p>适合白纸上的深色文字。自动纠偏会检测 ±10° 以内的文字行倾斜。</p>
    </>
  );
}
