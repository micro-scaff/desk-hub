import type {
  IPoint
} from "../geometry";

/**
 * 位置相对选区归一化，尺寸、不透明度与预览的缩放比例无关。
 */
interface IWatermark {
  content: string | HTMLCanvasElement;
  color: string;
  position: IPoint;
  size: number;
  opacity: number;
  angle: number;
  tiled: boolean;
}

export type { IWatermark as default };
