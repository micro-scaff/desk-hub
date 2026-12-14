import type {
  IPoint
} from "../geometry";
import type TDrawingTool from "./TDrawingTool";

/** 每条标注保存自己的颜色和线宽，切换工具或撤销时仍可按原样重绘。 */
interface IShape {
  tool: Exclude<TDrawingTool, "select">;
  points: IPoint[];
  color: string;
  lineWidth: number;
  text?: string;
}

export type { IShape as default };
