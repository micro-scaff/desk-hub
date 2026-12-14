import type {
  IShape,
  TDrawingTool
} from "./drawing";
import {
  clamp,
  rectangle,
  resize
} from "./geometry";
import type {
  IPoint,
  IRect
} from "./geometry";

type TDrag =
  | {
    type: "select";
    start: IPoint;
    previous?: IRect;
  }
  | {
    type: "move";
    start: IPoint;
    box: IRect;
  }
  | {
    type: "resize";
    direction: string;
    box: IRect;
  }
  | {
    type: "paint";
    mark: IShape;
    bounds: IRect;
  };

interface IDragOrigin {
  point: IPoint;
  selection?: IRect;
  direction?: string;
  tool: TDrawingTool;
  color: string;
  scale: number;
}

export function beginDrag({
  point, selection, direction, tool, color, scale
}: IDragOrigin): TDrag {
  if (selection && direction) {
    return {
      type: "resize",
      direction,
      box: selection
    };
  }

  if (!selection || point.x < selection.x || point.y < selection.y ||
      point.x > selection.x + selection.width || point.y > selection.y + selection.height) {
    return {
      type: "select",
      start: point,
      previous: selection
    };
  }

  if (tool === "select") {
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
      tool,
      points: [
        point
      ],
      color,
      lineWidth: 2.5 * scale
    }
  };
}

export function selectionAt(action: Exclude<TDrag, { type: "paint" }>, point: IPoint, image: IRect, final: boolean): IRect | undefined {
  if (action.type === "select") {
    const next = rectangle(action.start, point);

    if (next.width && next.height) {
      return next;
    }

    return final ? action.previous ?? image : undefined;
  }

  const {
    box
  } = action;

  if (action.type === "resize") {
    const next = resize(box, action.direction, point);

    return next.width && next.height ? next : undefined;
  }

  return {
    ...box,
    x: clamp(box.x + point.x - action.start.x, 0, image.width - box.width),
    y: clamp(box.y + point.y - action.start.y, 0, image.height - box.height)
  };
}

export function extendMark(mark: IShape, point: IPoint): IShape {
  const points = mark.tool === "pen" ? [
    ...mark.points,
    point
  ] : [
    mark.points[0],
    point
  ];

  return {
    ...mark,
    points
  };
}

export type { TDrag };
