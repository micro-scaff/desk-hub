/**
 * 同一原画的像素、关节遮挡关系与分件结果，通过比例和原点映射到逻辑画布。
 */
interface IPlate {
  size: number;
  pixels: Buffer;
  names: string[];
  map: Uint8Array;
  clearance: Uint8Array;
  unit: number;
  origin: [x: number, y: number];
  area: number;
  pieces: Record<string, Buffer>;
}

export type { IPlate as default };
