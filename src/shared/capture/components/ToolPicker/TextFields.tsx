import type {
  JSX
} from "react";

import t from "@/i18";
import {
  ColorField
} from "@/shared/components";

import type {
  IToolPickerProps
} from "../../types";
import NumberField from "./NumberField";

/**
 * 按标注种类展示文字样式并支持修改所选对象。
 * @param props 文字标注配置。
 * @param props.kind 正在编辑的标注种类。
 * @param props.ink 当前画笔样式。
 * @param props.change 更新文字样式的回调。
 * @param props.objects 选中的标注列表。
 * @returns 字号等文本属性控件。
 */
export default function TextFields({
  kind, ink, change, objects
}: IToolPickerProps): JSX.Element {
  return (
    <>
      <NumberField
        label={t("common:fontSize")}
        min={6}
        max={500}
        value={ink.fontSize ?? 18}
        change={fontSize => {
          return change({
            fontSize
          });
        }} />

      {kind === "badge" ? (
        <NumberField
          label={t((objects.length > 0) ? "common:sequence" : "common:nextNumber")}
          min={1}
          max={99_999}
          value={ink.counter ?? 1}
          change={counter => {
            return change({
              counter
            });
          }} />
      ) : (
        <>
          <label>
            <span>
              {t("common:background")}
            </span>

            <ColorField
              label={t("common:background")}
              value={ink.background ?? "#ffffff"}
              onChange={background => {
                return change({
                  background,
                  backgroundOpacity: ink.backgroundOpacity || 1
                });
              }} />
          </label>

          <NumberField
            label={t("common:background2")}
            max={100}
            value={Math.round((ink.backgroundOpacity ?? 0) * 100)}
            change={value => {
              return change({
                backgroundOpacity: value / 100
              });
            }} />

          <NumberField
            label={t("common:padding")}
            max={100}
            value={ink.padding ?? 4}
            change={padding => {
              return change({
                padding
              });
            }} />

          <label>
            <span>
              {t("common:outline")}
            </span>

            <ColorField
              label={t("common:outline")}
              value={ink.outline ?? "#ffffff"}
              onChange={outline => {
                return change({
                  outline,
                  outlineWidth: ink.outlineWidth || 2
                });
              }} />
          </label>

          <NumberField
            label={t("common:outlineWidth")}
            max={50}
            value={ink.outlineWidth ?? 2}
            change={outlineWidth => {
              return change({
                outlineWidth
              });
            }} />
        </>
      )}
    </>
  );
}
