import type {
  TDrawingTool
} from "../drawing";
import type {
  IPoint,
  IRect
} from "../geometry";
import type IInk from "../drawing/IInk";
import type TDrag from "./TDrag";
import windowAt from "./windowAt";

interface IDragOrigin {
  point: IPoint;
  selection?: IRect;
  windows?: IRect[];
  redraw?: boolean;
  direction?: string;
  tool: TDrawingTool;
  color: string;
  ink?: IInk;
  scale: number;
}

/**
 * 判断手势用途，首次按下时记录候选窗口，直到松手才区分单击和框选。
 * @param options 指针起点、已有选区、窗口和工具信息。
 * @returns 后续采样使用的手势状态。
 */
export default function beginDrag(options: IDragOrigin): TDrag {
  const {
    point, selection, windows, direction, tool, color, scale, ink, redraw
  } = options;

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
      candidate: !selection && tool === "select" ? windowAt(windows, point) : undefined,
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
