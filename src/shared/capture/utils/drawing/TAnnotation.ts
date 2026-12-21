import type {
  IWatermark
} from "@/shared/utils/watermark";

import type {
  IRect
} from "../geometry";
import type IShape from "./IShape";

/** 已提交的水印固定在当时的选区内，之后移动裁剪框不会改变标注。 */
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
