/** 仓鼠的跑轮和支架。 */
import type IPart from "../rig/types/IPart";
import joint from "../rig/joints/joint";

/**
 * 按步相旋转轮面，确保支架保持静止。
 * @param p 当前姿态和道具参数。
 * @param result 当前图层表。
 * @returns {void} 无返回值。
 */
export default function toy(p: Record<string, number>, result: Record<string, IPart>): void {
  const alpha = p.ParamPlay;

  result.Wheel = {
    point: joint(undefined, 128, 120, p.ParamBallX),
    alpha
  };
  result.Stand = {
    point: joint(undefined, 128, 120),
    alpha
  };
}
