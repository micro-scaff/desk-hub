/** 小鸡追逐的蝴蝶及其振翅投影。 */
import type IPart from "../rig/types/IPart";
import joint from "../rig/joints/joint";

/**
 * 将振翅形变投影到接近喙尖或离开小鸡的飞行轨迹上。
 * @param out 需要添加道具的本帧图层。
 * @param p 当前动作的关节和道具参数。
 * @returns {void} 无返回值。
 */
export default function toy(out: Record<string, IPart>, p: Record<string, number>): void {
  const play = p.ParamPlay;

  const visit = p.ParamVisit ?? 0;

  const low = p.ParamFlight ?? 0;

  const tilt = p.ParamBank ?? 0;

  const arc = joint(undefined, 226 - 48 * visit, 56 + 112 * low - 35 * visit, -23 + 14 * tilt + 22 * visit, .93 - .27 * visit);

  out.Butterfly = {
    columns: 8,
    rows: 4,
    alpha: play,

    /**
     * 根据扇翼进度压缩蝶翼并抬高翼尖。
     * @param x 横向局部坐标。
     * @param y 纵向局部坐标。
     * @returns 本帧画面内的坐标。
     */
    point(x, y) {
      const fan = (1 + (p.ParamFlutter ?? 0)) * .5;

      return arc(x * (.48 + .52 * fan), y + Math.abs(x) * (1 - fan) * .48);
    }
  };
}
