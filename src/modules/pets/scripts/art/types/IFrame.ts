/** 记录图层在逻辑画布和图集纹理中的位置。 */
import type TBox from "./TBox";

/**
 * 单个图层的标识、逻辑画框和装箱后的像素范围。
 */
interface IFrame {
  id: string;
  box: TBox;
  frame: TBox;
}

export type { IFrame as default };
