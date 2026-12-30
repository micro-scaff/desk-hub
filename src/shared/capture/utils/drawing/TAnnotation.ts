import type {
  IWatermark
} from "@/shared/utils/watermark";

import type {
  IRect
} from "../geometry";
import type IShape from "./IShape";

/**
 * 可提交到历史记录的图形或水印。水印保留提交时的选区，后续调整裁剪框不会改变其位置。
 */
type TAnnotation =
  | IShape
  | {
      tool: "watermark";
      id?: string;
      angle?: number;
      bounds: IRect;
      watermark: IWatermark;
    };

export type { TAnnotation as default };
