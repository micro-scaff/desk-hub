import type {
  ReactElement
} from "react";

import t from "@/i18";
import {
  ColorField,
  Segments,
  Slider
} from "@/shared/components";

import type IMontage from "../../types/IMontage";

interface IProps {
  options: IMontage;
  update: (options: IMontage) => void;
}

/**
 * 调整图片拼接方式、缩放、间距和底色。
 * @param props 图片拼接参数。
 * @param props.options 当前拼接设置。
 * @param props.update 应用修改后的设置。
 * @returns 图片拼接选项。
 */
export default function StitchOptions({
  options, update
}: IProps): ReactElement {
  const directions = [
    {
      value: "vertical",
      label: t("stitch:vertical")
    },
    {
      value: "horizontal",
      label: t("stitch:horizontal")
    },
    {
      value: "grid",
      label: t("stitch:grid")
    }
  ] as const;

  return (
    <>
      <Segments
        label={t("stitch:stitchingMode")}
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
          {t("stitch:imagesPerRow", {
            value1: String(options.columns)
          })}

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
        {t("stitch:imageScale", {
          value1: String(options.scale)
        })}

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
        {t("stitch:imageSpacingPx", {
          value1: String(options.gap)
        })}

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
        <span>
          {t("stitch:backgroundColor")}
        </span>

        <ColorField
          label={t("stitch:backgroundColor")}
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
