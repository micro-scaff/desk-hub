import type {
  JSX
} from "react";

import {
  ArrowUpRight,
  Blend,
  Circle,
  MousePointer2,
  Pencil,
  Square,
  Type
} from "lucide-react";

import type {
  TDrawingTool
} from "../../utils/drawing";
import styles from "./ToolPicker.module.css";

const tools = [
  [
    "select",
    "调整选区",
    MousePointer2
  ],
  [
    "rectangle",
    "矩形",
    Square
  ],
  [
    "ellipse",
    "椭圆",
    Circle
  ],
  [
    "arrow",
    "箭头",
    ArrowUpRight
  ],
  [
    "pen",
    "画笔",
    Pencil
  ],
  [
    "text",
    "文字",
    Type
  ],
  [
    "mosaic",
    "马赛克",
    Blend
  ]
] as const;

export interface IToolPickerProps {
  tool: TDrawingTool;
  setTool: (tool: TDrawingTool) => void;
  color: string;
  setColor: (color: string) => void;
}

export function ToolPicker({
  tool, setTool, color, setColor
}: IToolPickerProps): JSX.Element {
  return (
    <>
      {tools.map(item => {
        const [
          id,
          name,
          Icon
        ] = item;

        return (
          <button
            key={id}
            type="button"
            title={name}
            aria-label={name}
            aria-pressed={tool === id}
            onClick={() => {
              return setTool(id);
            }}>
            <Icon />
          </button>
        );
      })}

      <input
        className={styles.swatch}
        title="标注颜色"
        aria-label="标注颜色"
        type="color"
        value={color}
        onChange={event => {
          return setColor(event.target.value);
        }} />
    </>
  );
}
