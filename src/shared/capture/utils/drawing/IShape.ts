import type {
  IPoint
} from "../geometry";
import type TDrawingTool from "./TDrawingTool";
import type IInk from "./IInk";

/**
 * 使用原图坐标记录的可绘制标注，包含工具、点列、笔触和可选的文字或放大镜采样点。
 */
interface IShape extends IInk {
  id?: string;
  tool: Exclude<TDrawingTool, "select" | "object" | "lasso">;
  points: IPoint[];
  text?: string;
  scale?: number;

  /**
   * 放大镜的取样中心独立于镜片位置。
   */
  sample?: IPoint;
}

export type { IShape as default };
