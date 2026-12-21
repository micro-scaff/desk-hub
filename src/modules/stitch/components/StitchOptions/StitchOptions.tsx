import type {
  ReactElement
} from "react";

import {
  ColorField,
  Segments,
  Slider
} from "@/shared/components";

import type IMontage from "../../types/IMontage";

const directions = [
  {
    value: "vertical",
    label: "纵向"
  },
  {
    value: "horizontal",
    label: "横向"
  },
  {
    value: "grid",
    label: "网格"
  }
] as const;

interface IProps {
  options: IMontage;
  update: (options: IMontage) => void;
}

export default function StitchOptions({
  options, update
}: IProps): ReactElement {
  return (
    <>
      <Segments
        label="拼接方式"
        value={options.direction}
        options={directions}
        onChange={direction => {
          update({
            ...options,
            direction
          });
        }} />

      {options.direction === "grid" && (
        <label>
          {`每行 ${options.columns} 张`}

          <Slider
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

        <Slider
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

        <Slider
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

        <ColorField
          label="背景颜色"
          value={options.background}
          onChange={background => {
            update({
              ...options,
              background
            });
          }} />
      </label>
    </>
  );
}
