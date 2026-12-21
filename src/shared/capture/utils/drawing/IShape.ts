import type {
  IPoint
} from "../geometry";
import type TDrawingTool from "./TDrawingTool";
import type IInk from "./IInk";

interface IShape extends IInk {
  id?: string;
  tool: Exclude<TDrawingTool, "select" | "object" | "lasso">;
  points: IPoint[];
  text?: string;
  scale?: number;

  /** 放大镜的取样中心独立于镜片位置。 */
  sample?: IPoint;
}

export type { IShape as default };
