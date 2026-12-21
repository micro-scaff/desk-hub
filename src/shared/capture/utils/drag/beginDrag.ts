import type {
  TDrawingTool
} from "../drawing";
import type {
  IPoint,
  IRect
} from "../geometry";
import type IInk from "../drawing/IInk";
import type TDrag from "./TDrag";

interface IDragOrigin {
  point: IPoint;
  selection?: IRect;
  redraw?: boolean;
  direction?: string;
  tool: TDrawingTool;
  color: string;
  ink?: IInk;
  scale: number;
}

/** 优先响应缩放手柄。选区外开始新框选，选区内根据工具移动或标注。 */
export default function beginDrag({
  point, selection, direction, tool, color, scale, ink, redraw
}: IDragOrigin): TDrag {
  if (selection && direction) {
    return {
      type: "resize",
      direction,
      box: selection
    };
  }

  if (
    redraw ||
    !selection ||
    point.x < selection.x ||
    point.y < selection.y ||
    point.x > selection.x + selection.width ||
    point.y > selection.y + selection.height
  ) {
    return {
      type: "select",
      start: point,
      previous: selection
    };
  }

  const picking = tool === "object" || tool === "lasso";

  if (tool === "select" || picking) {
    return {
      type: "move",
      start: point,
      box: selection
    };
  }

  return {
    type: "paint",
    bounds: selection,
    mark: {
      ...ink,
      scale,
      tool,
      points: [
        point
      ],
      color,

      // 把预览中的笔画宽度换算为原图像素。
      lineWidth: (ink?.lineWidth ?? 2.5) * scale
    }
  };
}
