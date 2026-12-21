import {
  clamp,
  rectangle,
  resize
} from "../geometry";
import type {
  IPoint,
  IRect
} from "../geometry";
import type TDrag from "./TDrag";
import fitAspect from "../geometry/fitAspect";

/** 根据当前指针位置计算选区。移动选区时保留宽高，限制左上角的活动范围。 */
export default function selectionAt(action: Exclude<TDrag, { type: "paint" }>, point: IPoint, image: IRect, final: boolean, ratio?: number): IRect | undefined {
  if (action.type === "select") {
    const next = ratio ? fitAspect(action.start, point, image, ratio) : rectangle(action.start, point);

    if (next.width && next.height) {
      return next;
    }

    if (!final) {
      return;
    }

    // 仅在首次单击时全选。单向拖动或拖回起点都不应意外选中整个屏幕。
    const click = !action.moved && !next.width && !next.height;

    return action.previous ?? (click ? image : undefined);
  }

  const {
    box
  } = action;

  if (action.type === "resize") {
    const next = ratio ? fitAspect(box, point, image, ratio, action.direction) : resize(box, action.direction, point);

    if (next.width && next.height) {
      return next;
    }

    // 恰好缩到对边时恢复原选区，避免采用上一次移动事件留下的中间尺寸。
    return final ? action.box : undefined;
  }

  return {
    ...box,
    x: clamp(box.x + point.x - action.start.x, 0, image.width - box.width),
    y: clamp(box.y + point.y - action.start.y, 0, image.height - box.height)
  };
}
