import type IPoint from "./IPoint";

/**
 * 选区的起点固定在左上角，宽高均为非负数。
 */
interface IRect extends IPoint {
  width: number;
  height: number;
}

export type { IRect as default };
