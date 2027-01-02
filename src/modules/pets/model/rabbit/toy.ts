/** 兔子的柳草圈和落地投影。 */
import type IPart from "../rig/types/IPart";
import joint from "../rig/joints/joint";

/**
 * 从口鼻位置抛出草圈，腾空后按高度缩小地面投影。
 * @param p 当前姿态和道具参数。
 * @param result 当前图层表。
 * @param muzzle 叼住草圈的口鼻关节。
 * @returns {void} 无返回值。
 */
export default function toy(p: Record<string, number>, result: Record<string, IPart>, muzzle: IPart["point"]): void {
  const alpha = p.ParamPlay;

  const [
    x,
    y
  ] = muzzle(0, 20);

  const center = x + (214 - x) * p.ParamBallX;

  // 叼圈途中趴下时，圈沿先落地，避免跟随口鼻一起沉到画幅外。
  const height = Math.min(214, y + 21 - p.ParamBallY);

  result.WillowRing = {
    point: joint(undefined, center, height, 360 * (p.ParamTwirl ?? 0)),
    alpha
  };
  result.RingShadow = {
    point: joint(undefined, center, 240, 0, .91 - .004 * p.ParamBallY),
    alpha: alpha * (.79 - .007 * p.ParamBallY)
  };
}
