import type {
  JSX
} from "react";

import {
  ArrowUpRight,
  Circle,
  CircleDotDashed,
  CirclePlus,
  Eraser,
  Grid3X3,
  Highlighter,
  LassoSelect,
  LineSquiggle,
  Minus,
  MousePointer2,
  Move,
  Pencil,
  Square,
  SquareRoundCorner,
  Type,
  ZoomIn
} from "lucide-react";

import type {
  IToolPickerProps
} from "../../types";
import CoverPicker from "../CoverPicker/CoverPicker";
import ToolGroup from "./ToolGroup";

const groups = [
  [
    "选择标注方式",
    [
      [
        "object",
        "选中标注",
        MousePointer2
      ],
      [
        "lasso",
        "套索选中",
        LassoSelect
      ]
    ]
  ],
  [
    "图形工具",
    [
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
        "round",
        "圆角矩形",
        SquareRoundCorner
      ]
    ]
  ],
  [
    "线条工具",
    [
      [
        "arrow",
        "箭头",
        ArrowUpRight
      ],
      [
        "line",
        "直线",
        Minus
      ],
      [
        "polyline",
        "折线",
        LineSquiggle
      ]
    ]
  ],
  [
    "绘画工具",
    [
      [
        "pen",
        "画笔",
        Pencil
      ],
      [
        "marker",
        "记号笔",
        Highlighter
      ]
    ]
  ],
  [
    "文字与编号",
    [
      [
        "text",
        "文字",
        Type
      ],
      [
        "badge",
        "序号",
        CirclePlus
      ]
    ]
  ],
  [
    "遮挡与擦除",
    [
      [
        "mosaic",
        "马赛克",
        Grid3X3
      ],
      [
        "blur",
        "模糊",
        CircleDotDashed
      ],
      [
        "eraser",
        "橡皮擦",
        Eraser
      ]
    ]
  ]
] as const;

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
