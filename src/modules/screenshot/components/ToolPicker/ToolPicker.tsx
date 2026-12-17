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
import ToolGroup from "./ToolGroup";
import groups from "./toolGroups";

export default function ToolPicker({
  tool, setTool, ...rest
}: IToolPickerProps): JSX.Element {
  return (
    <>
      <button
        title="调整截图选区"
        aria-label="调整选区"
        aria-pressed={tool === "select"}
        onClick={() => {
          return setTool("select");
        }}>
        <Move />
      </button>

      {groups.map(([
        title,
        items
      ]) => {
        return (
          <ToolGroup
            key={title}
            title={title}
            items={items}
            tool={tool}
            setTool={setTool} />
        );
      })}

      <button
        title="拖动画出放大镜，选中后拖动圆心取样"
        aria-label="放大镜"
        aria-pressed={tool === "lens"}
        onClick={() => {
          return setTool("lens");
        }}>
        <ZoomIn />
      </button>

      <CoverPicker
        tool={tool}
        setTool={setTool}
        {...rest} />
    </>
  );
}
