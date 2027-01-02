/**
 * 单龄原画的关节和分件标注，位置使用 400 × 400 坐标，角度单位为度。
 */
interface ILandmarks {
  body: [x: number, y: number];
  head: [neckX: number, neckY: number, x: number, y: number];
  eyes: [x: number, y: number, rx: number, ry: number, angle?: number][];
  mouth: [x: number, y: number, width: number, angle?: number];

  /** 头部只记录轮廓，其他部件还在轮廓前记录根部和末端两点。 */
  bones: Record<string, number[]>;
  fit?: number;
  front?: string[];
}

export type { ILandmarks as default };
