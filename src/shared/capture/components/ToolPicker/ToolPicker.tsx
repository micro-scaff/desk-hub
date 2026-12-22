import {
  createElement
} from "react";
import type {
  JSX
} from "react";

import {
  Move,
  ZoomIn
} from "lucide-react";

import t from "@/i18";

import type {
  IToolPickerProps
} from "../../types";
import CoverPicker from "../CoverPicker/CoverPicker";
import groups from "./toolGroups";

interface IProps extends IToolPickerProps {
  floating: boolean;
  showLens: boolean;
  allowCrop?: boolean;
}

export default function ToolPicker({
  floating, showLens, allowCrop = true, ...tools
}: IProps): JSX.Element {
  const {
    tool, setTool
  } = tools;

  return (
    <>
      {groups.map(([
        title,
        items
      ]) => {
        return (
          <div
            key={title}
            role="group"
            aria-label={title}>
            {items.map(([
              value,
              name,
              icon
            ]) => {
              if (value === "select" && !allowCrop) {
                return null;
              }

              const adjust = floating && value === "select";

              return (
                <button
                  key={value}
                  title={adjust ? t("common:adjustScreenshotSelection") : name}
                  aria-label={adjust ? t("common:adjustSelection") : name}
                  aria-pressed={tool === value}
                  onClick={() => {
                    return setTool(value);
                  }}>
                  {createElement(adjust ? Move : icon)}
                </button>
              );
            })}

          </div>
        );
      })}

      <CoverPicker {...tools} />

      {showLens && (
        <button
          title={t("common:dragToCreateAMagnifierThenMoveIts")}
          aria-label={t("common:magnifier")}
          aria-pressed={tool === "lens"}
          onClick={() => {
            return setTool("lens");
          }}>
          <ZoomIn />
        </button>
      )}
    </>
  );
}
