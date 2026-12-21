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
                  title={adjust ? "调整截图选区" : name}
                  aria-label={adjust ? "调整选区" : name}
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
          title="拖动画出放大镜，选中后拖动圆心取样"
          aria-label="放大镜"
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
