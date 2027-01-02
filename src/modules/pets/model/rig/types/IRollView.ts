/** 多视角原画的取样矩形、染色标注及沿任意方向计算支撑点的外轮廓。 */
import type IMaterial from "../../appearance/IMaterial";

/** 所有归一化标注均相对于本视角的 box。 */
interface IRollView {
  box: number[];
  frame: number[];
  center: number[];
  hull: number[][];
  tone?: number[];
  material?: IMaterial;
  floor: number[];
}

export type { IRollView as default };
