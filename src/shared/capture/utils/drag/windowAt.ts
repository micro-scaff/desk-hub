import type {
  IPoint,
  IRect
} from "../geometry";

/**
 * 按前后层级查找指针下的第一个窗口，右边和下边归相邻窗口。
 * @param windows 当前屏幕上的窗口矩形，按从前到后排列。
 * @param point 当前屏幕内的原图像素坐标，未进入该屏时为空。
 * @returns 命中窗口的矩形，未命中时为空。
 */
export default function windowAt(windows?: IRect[], point?: IPoint): IRect | undefined {
  return point && windows?.find(box => {
    return point.x >= box.x && point.x < box.x + box.width && point.y >= box.y && point.y < box.y + box.height;
  });
}
