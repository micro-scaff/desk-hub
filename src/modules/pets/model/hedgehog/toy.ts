/** 刺猬推板栗时的道具投影。 */
import type IPart from "../rig/types/IPart";
import joint from "../rig/joints/joint";

/**
 * 板栗沿地面翻滚，弹起时缩小地面的影子。
 * @param p 当前姿态和道具参数。
 * @param out 当前图层表。
 * @returns {void} 无返回值。
 */
export default function toy(p: Record<string, number>, out: Record<string, IPart>): void {
  const x = 192 + 36 * p.ParamBallX;

  out.Chestnut = {
    point: joint(undefined, x, 218 - 8 * p.ParamBallY, 145 * p.ParamBallX),
    alpha: p.ParamPlay
  };
  out.BallShadow = {
    point: joint(undefined, x, 238, 0, 1 - .3 * p.ParamBallY),
    alpha: p.ParamPlay
  };
}
