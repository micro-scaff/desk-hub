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

/**
 * 根据当前指针位置计算选区。
 * @param action 选区手势。
 * @param point 当前原图坐标。
 * @param image 图像边界。
 * @param final 是否为最终提交。
 * @param ratio 锁定的宽高比。
 * @returns 可用选区，尚未形成有效选区时为空。
 */
export default function selectionAt(action: Exclude<TDrag, { type: "paint" }>, point: IPoint, image: IRect, final: boolean, ratio?: number): IRect | undefined {
  if (action.type === "select") {
    const next = ratio ? fitAspect(action.start, point, image, ratio) : rectangle(action.start, point);

    if (next.width && next.height) {
      return next;
    }

    if (!final) {
      return;
    }

    // 单向拖动或拖回起点都不能误选窗口或整屏。
    const click = !action.moved && !next.width && !next.height;

    return action.previous ?? (click ? action.candidate ?? image : undefined);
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
