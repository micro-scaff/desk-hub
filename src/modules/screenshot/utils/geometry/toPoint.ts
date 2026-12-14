import clamp from "./clamp";
import type IPoint from "./IPoint";
import type IRect from "./IRect";

/** 把视口坐标还原为原图像素。绘制标注时，坐标还需限制在选区内。 */
export default function toPoint(event: Pick<PointerEvent, "clientX" | "clientY">, rect: DOMRect, image: IRect, bounds = image): IPoint {
  return {
    x: clamp(Math.round((event.clientX - rect.left) * image.width / rect.width), bounds.x, bounds.x + bounds.width),
    y: clamp(Math.round((event.clientY - rect.top) * image.height / rect.height), bounds.y, bounds.y + bounds.height)
  };
}
