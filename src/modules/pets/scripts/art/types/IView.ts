/** 将翻滚视角的几何标注与待装箱原画关联。 */
import type IRollView from "../../../model/rig/types/IRollView";
import type IMaterial from "../../../model/appearance/IMaterial";
import type ITexture from "./ITexture";

/**
 * 独立翻滚视角与主图共用装箱流程，保留重心、轮廓和着地采样。
 */
interface IView extends Omit<IRollView, "box" | "frame">, ITexture {
  material: IMaterial;
  tone: number[];
}

export type { IView as default };
