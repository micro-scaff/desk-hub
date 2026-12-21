import type {
  JSX
} from "react";

import {
  ColorField
} from "@/shared/components";

import type {
  IToolPickerProps
} from "../../types";
import NumberField from "./NumberField";

export default function TextFields({
  kind, ink, change, objects
}: IToolPickerProps): JSX.Element {
  return (
    <>
      <NumberField
        label="字号"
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
          label={objects.length > 0 ? "序号" : "下个序号"}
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
            <span>底色</span>

            <ColorField
              label="底色"
              value={ink.background ?? "#ffffff"}
              onChange={background => {
                return change({
                  background,
                  backgroundOpacity: ink.backgroundOpacity || 1
                });
              }} />
          </label>

          <NumberField
            label="底色 %"
            max={100}
            value={Math.round((ink.backgroundOpacity ?? 0) * 100)}
            change={value => {
              return change({
                backgroundOpacity: value / 100
              });
            }} />

          <NumberField
            label="内边距"
            max={100}
            value={ink.padding ?? 4}
            change={padding => {
              return change({
                padding
              });
            }} />

          <label>
            <span>描边</span>

            <ColorField
              label="描边"
              value={ink.outline ?? "#ffffff"}
              onChange={outline => {
                return change({
                  outline,
                  outlineWidth: ink.outlineWidth || 2
                });
              }} />
          </label>

          <NumberField
            label="描边宽度"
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
