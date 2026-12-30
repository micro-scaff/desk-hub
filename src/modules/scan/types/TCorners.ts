import type IPoint from "./IPoint";

/**
 * 从左上角开始顺时针排列的四个顶点。边界检测时使用像素坐标，页面设置中使用归一化坐标。
 */
type TCorners = [IPoint, IPoint, IPoint, IPoint];

export type { TCorners as default };
