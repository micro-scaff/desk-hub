/** 定义离线制图使用的矢量分件。 */
import type TBox from "./TBox";

/**
 * 单个部件的名称、局部边界及用于生成离线纹理的矢量原画。
 */
interface ILayer {
  id: string;
  box: TBox;
  svg: string;
}

export type { ILayer as default };
