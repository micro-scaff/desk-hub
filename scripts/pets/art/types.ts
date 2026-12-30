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

/**
 * 按物种绘制部件，按添加顺序确定各图层的遮挡关系。
 */
export interface IArt {
  dog: boolean;

  /**
   * 按绘制顺序追加一层用于生成离线纹理的部件。
   * @param id 图层标识。
   * @param box 部件在局部坐标系中的边界。
   * @param svg 该图层的 SVG 图形。
   * @returns {void} 无返回值。
   */
  add: (id: string, box: TBox, svg: string) => void;
}
