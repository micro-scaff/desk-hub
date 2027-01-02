/** 描述猫咪分层制图中使用的原画采样与像素处理回调。 */
import type sharp from "sharp";

import type TBox from "../../../scripts/art/types/TBox";

/**
 * 在原画坐标系中修改一个裁切像素。
 * @param color 可直接修改的 RGBA 四通道。
 * @param x 原画横坐标。
 * @param y 原画纵坐标。
 * @param index 像素在裁切区域内的序号。
 * @param read 读取原画指定位置的四个通道。
 * @returns {void} 无返回值。
 */
type TEdit = (color: Uint8ClampedArray, x: number, y: number, index: number, read: (x: number, y: number) => Buffer) => void;

/**
 * 以像素为单位从透明原画裁切分件。
 * @param rect 左上角坐标及宽高。
 * @param edit 可选的逐像素处理函数。
 * @returns 供后续合成的透明贴图。
 */
type TSource = (rect: Readonly<TBox>, edit?: TEdit) => sharp.Sharp;

export type { TSource as default };
