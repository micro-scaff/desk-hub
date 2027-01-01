/**
 * 描述画板指针手势产生的渲染状态和事件入口。
 */
import type {
  PointerEvent,
  RefObject
} from "react";

import type {
  IShape
} from "../utils/drawing";
import type {
  IRect
} from "../utils/geometry";

/**
 * 供画板渲染的预览、选区与手势操作。
 */
interface IDragState {
  preview: RefObject<HTMLCanvasElement | null>;
  selection?: IRect;
  label?: IShape;
  dragging: boolean;
  setLabel: (mark?: IShape) => void;
  start: (event: PointerEvent<HTMLDivElement>) => void;
  update: (event: PointerEvent<HTMLDivElement>) => void;
}

export type { IDragState as default };
