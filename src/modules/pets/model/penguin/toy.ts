/** 企鹅在冰面推雪团时的道具和雪沫投影。 */
import type IPart from "../rig/types/IPart";
import joint from "../rig/joints/joint";

/**
 * 雪团随喙尖推进而滚动，雪沫离开冰面后消散。
 * @param out 需要添加道具的本帧图层。
 * @param p 当前动作的关节和道具参数。
 * @returns {void} 无返回值。
 */
export default function toy(out: Record<string, IPart>, p: Record<string, number>): void {
  const play = p.ParamPlay;

  const snow = p.ParamSnow ?? 0;

  out.Ice = {
    point: joint(undefined, 128, 237),
    alpha: play
  };
  out.Snowball = {
    point: joint(undefined, 228 - 19 * p.ParamRoll, 216 - 2 * snow, -57 * p.ParamRoll),
    alpha: play
  };
  out.Powder = {
    point: joint(undefined, 228, 223 - 9 * snow, -5 * snow, .76),
    alpha: play * snow
  };
}
