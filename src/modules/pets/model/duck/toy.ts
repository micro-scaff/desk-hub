/** 小鸭的池塘、泡泡和水花投影。 */
import type IPart from "../rig/types/IPart";
import joint from "../rig/joints/joint";

/**
 * 泡泡升至翼尖后破裂，水面在原地等待下一颗泡泡。
 * @param out 需要添加道具的本帧图层。
 * @param p 当前动作的关节和道具参数。
 * @returns {void} 无返回值。
 */
export default function toy(out: Record<string, IPart>, p: Record<string, number>): void {
  const play = p.ParamPlay;

  const rising = (p.ParamFloat ?? 0) * (1 - (p.ParamReform ?? 0));

  const pop = p.ParamBurst ?? 0;

  out.Pond = {
    point: joint(undefined, 128, 237),
    alpha: play
  };

  // 切换到进食时，泡泡与水花须随水池一同退场。
  out.Bubble = {
    point: joint(undefined, 230 - 6 * rising, 225 - 73 * rising, 0, .53 + .45 * rising),
    alpha: play * (p.ParamBubble ?? 0)
  };
  out.Spray = {
    point: joint(undefined, 224, 162, -3 * pop, .41 + .49 * pop),
    alpha: play * (p.ParamSpray ?? 0)
  };
}
