/** 定义动作画板自动分割期间复用的连通域信息。 */

/**
 * 每个主体保留连通域编号和重心，边缘扩展时复用标记表与遍历队列。
 */
interface ISheetMask {
  labels: Int32Array;
  queue: Int32Array;
  parts: {
    id: number;
    x: number;
    y: number;
  }[];
}

export type { ISheetMask as default };
