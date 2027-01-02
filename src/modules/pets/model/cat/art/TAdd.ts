/** 定义猫咪分件和染色蒙版共用的纹理登记方法。 */
import type sharp from "sharp";

import type TBox from "../../../scripts/art/types/TBox";

/**
 * 将一张分件纹理加入当前阶段的图集。
 * @param id 图层标识。
 * @param image 带透明通道的分件原图。
 * @param scale 相对原图的采样比例。
 * @param box 局部网格范围，默认使用单位矩形。
 * @returns {void} 无返回值。
 */
type TAdd = (id: string, image: sharp.Sharp, scale: number, box?: TBox) => void;

export type { TAdd as default };
