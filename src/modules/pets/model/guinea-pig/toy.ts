/** 豚鼠跳跃时的雏菊投影。 */
import type IPart from "../rig/types/IPart";

/**
 * 随豚鼠横移调整花朵位置，茎部受气流影响弯曲。
 * @param p 当前姿态和道具参数。
 * @param result 当前图层表。
 * @returns {void} 无返回值。
 */
export default function toy(p: Record<string, number>, result: Record<string, IPart>): void {
  const alpha = p.ParamPlay;

  const across = p.ParamAcross ?? 0;

  const wind = across * .12;

  result.Daisy = {
    columns: 4,
    rows: 7,

    /**
     * 计算花瓣与花茎相对根部的横向偏移。
     * @param x 局部横坐标。
     * @param y 局部纵坐标。
     * @returns 偏移后的花朵坐标。
     */
    point(x, y) {
      return [
        128 - .86 * across + x + wind * ((34 - y) / 50) ** 2,
        204 + y
      ];
    },
    alpha
  };
}
