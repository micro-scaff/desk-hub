import type {
  ReactElement
} from "react";

import type {
  IMontage
} from "../../types";

interface IProps {
  options: IMontage;
  update: (options: IMontage) => void;
}

export default function StitchOptions({
  options, update
}: IProps): ReactElement {
  return (
    <>
      <label>
        <span>拼接方式</span>

        <select
          value={options.direction}
          onChange={event => {
            update({
              ...options,
              direction: event.target.value as IMontage["direction"]
            });
          }}>
          <option value="vertical">纵向长图</option>
          <option value="horizontal">横向拼接</option>
          <option value="grid">网格拼接</option>
        </select>
      </label>

      {options.direction === "grid" && (
        <label>
          {`每行 ${options.columns} 张`}

          <input
            type="range"
            min={2}
            max={6}
            value={options.columns}
            onChange={event => {
              update({
                ...options,
                columns: event.target.valueAsNumber
              });
            }} />
        </label>
      )}

      <label>
        {`图片缩放 · ${options.scale}%`}

        <input
          type="range"
          min={5}
          max={100}
          step={5}
          value={options.scale}
          onChange={event => {
            update({
              ...options,
              scale: event.target.valueAsNumber
            });
          }} />
      </label>

      <label>
        {`图片间距 · ${options.gap} px`}

        <input
          type="range"
          min={0}
          max={120}
          step={2}
          value={options.gap}
          onChange={event => {
            update({
              ...options,
              gap: event.target.valueAsNumber
            });
          }} />
      </label>

      <label>
        <span>背景颜色</span>

        <input
          type="color"
          value={options.background}
          onChange={event => {
            update({
              ...options,
              background: event.target.value
            });
          }} />
      </label>
    </>
  );
}
