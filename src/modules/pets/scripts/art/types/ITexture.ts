/** 定义进入图集装箱流程前的图像和采样范围。 */
import type {
  Sharp
} from "sharp";

import type TBox from "./TBox";

/**
 * 原始图像及其目标采样尺寸。完成装箱后才有纹理坐标。
 */
interface ITexture {
  image: Sharp;
  width: number;
  height: number;
  box: TBox;
  frame?: TBox;
}

export type { ITexture as default };
