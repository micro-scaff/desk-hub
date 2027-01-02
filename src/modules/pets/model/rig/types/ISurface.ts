/** 由制图程序写入的材质绑定，一个关节可以带动多个不同染色区。 */
import type IMaterial from "../../appearance/IMaterial";
import type IRollView from "./IRollView";
import type IActionSurface from "./IActionSurface";

interface ISurface {
  material?: IMaterial;
  views?: IRollView[];
  tone?: number[];
  action?: IActionSurface["action"];
  floor?: number[];
  id: string;
  box: number[];
  bone?: string;
  eye?: number;
  lid?: number;
  jaw?: boolean;
  dye?: string;
  pattern?: string;
}

export type { ISurface as default };
