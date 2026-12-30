import type {
  ReactElement
} from "react";

import t from "@/i18";
import {
  Segments,
  Slider
} from "@/shared/components";

import type {
  IFilterProps
} from "../../types";

/**
 * 调整签名提取阈值、墨色和裁剪方式。
 * @param props 签名提取参数。
 * @param props.options 当前提取设置。
 * @param props.update 应用修改后的设置。
 * @returns 签名提取选项。
 */
export default function SignatureOptions({
  options, update
}: IFilterProps): ReactElement {
  const inks = [
    {
      value: "",
      label: t("signature:keepOriginalColor")
    },
    {
      value: "#101010",
      label: t("signature:black")
    },
    {
      value: "#113c91",
      label: t("signature:blue")
    }
  ];

  return (
    <>
      <label>
        {t("signature:extractionThreshold", {
          value1: String(options.threshold)
        })}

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

      <p>
        {t("signature:raiseTheThresholdForFaintStrokesOrLower")}
      </p>

      <Segments
        label={t("signature:inkColor")}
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

        <span>
          {t("signature:automaticallyCropSurroundingWhitespace")}
        </span>
      </label>

      <p>
        {t("signature:checkerboardAreasAreTransparentExportAsTransparentPNG")}
      </p>
    </>
  );
}
