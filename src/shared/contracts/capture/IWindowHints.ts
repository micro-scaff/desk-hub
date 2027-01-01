/**
 * 主进程与截图浮层之间的选窗数据格式。
 */
import type {
  IPoint,
  IRect
} from "@/shared/utils/geometry";

/**
 * 一帧截图中按层级排列的窗口边界及指针初始位置，坐标单位为原图像素。
 */
interface IWindowHints {
  windows?: IRect[];
  cursor?: IPoint;
}

export type { IWindowHints as default };
