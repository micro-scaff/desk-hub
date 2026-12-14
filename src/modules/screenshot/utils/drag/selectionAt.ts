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

/** 根据当前指针位置计算选区。移动选区时保留宽高，限制左上角的活动范围。 */
export default function selectionAt(action: Exclude<TDrag, { type: "paint" }>, point: IPoint, image: IRect, final: boolean): IRect | undefined {
  if (action.type === "select") {
    const next = rectangle(action.start, point);

    if (next.width && next.height) {
      return next;
    }

    // 单击未拖出面积时恢复上次选区，首次单击则选中整张图。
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
