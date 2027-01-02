/**
 * 图层的矩形范围，前两项为左上角坐标，后两项为宽高。
 */
export type TBox = [x: number, y: number, width: number, height: number];

/**
 * 单个部件的名称、局部边界及用于生成离线纹理的矢量原画。
 */
export interface ILayer {
  id: string;
  box: TBox;
  svg: string;
}
