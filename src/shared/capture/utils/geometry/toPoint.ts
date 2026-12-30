import clamp from "@/shared/utils/geometry/clamp";
import type IPoint from "@/shared/utils/geometry/IPoint";
import type IRect from "@/shared/utils/geometry/IRect";

/**
 * 把视口中的指针位置换算为原图像素坐标并限制在可操作范围内。
 * @param event 含视口横纵坐标的指针事件。
 * @param rect 图像在视口中的显示矩形。
 * @param image 原图像素范围。
 * @param bounds 允许指针活动的范围，默认使用整幅原图。
 * @returns 按像素取整并限制在指定范围内的坐标。
 */
export default function toPoint(event: Pick<PointerEvent, "clientX" | "clientY">, rect: DOMRect, image: IRect, bounds = image): IPoint {
  return {
    x: clamp(Math.round((event.clientX - rect.left) * image.width / rect.width), bounds.x, bounds.x + bounds.width),
    y: clamp(Math.round((event.clientY - rect.top) * image.height / rect.height), bounds.y, bounds.y + bounds.height)
  };
}
