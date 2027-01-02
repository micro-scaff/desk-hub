/** 统一手工分格与自动分割产出的画板区域。 */

/**
 * 按年龄和动作顺序排列的像素包围盒。像素编号从 1 开始，零表示未分配。
 */
interface ISheetRegions {
  labels: Uint8Array | Int32Array;
  parts: {
    left: number;
    right: number;
    top: number;
    bottom: number;
  }[];
  counts: number[];
}

export type { ISheetRegions as default };
