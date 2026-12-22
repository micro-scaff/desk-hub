import type {
  JSX
} from "react";

import t from "@/i18";
import {
  Select
} from "@/shared/components";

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
      <Select
        label={t("common:arrowDirection")}
        value={direction}
        options={[
          {
            value: "none",
            label: t("common:noArrow")
          },
          {
            value: "end",
            label: t("common:oneWay")
          },
          {
            value: "start",
            label: t("common:reverse")
          },
          {
            value: "both",
            label: t("common:twoWay")
          }
        ]}
        onChange={value => {
          return change({
            direction: value as IInk["direction"]
          });
        }} />

      {direction !== "none" && (
        <>
          <Select
            label={t("common:arrowStyle")}
            value={ink.head ?? "open"}
            options={[
              {
                value: "open",
                label: t("common:open2")
              },
              {
                value: "filled",
                label: t("common:solidTriangle")
              },
              {
                value: "outline",
                label: t("common:hollowTriangle")
              }
            ]}
            onChange={value => {
              return change({
                head: value as IInk["head"]
              });
            }} />

          <NumberField
            label={t("common:arrowSize")}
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
