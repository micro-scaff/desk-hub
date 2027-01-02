/** 龙猫的浴沙盆和飞沙。 */
import type IPart from "../rig/types/IPart";
import joint from "../rig/joints/joint";

/**
 * 在盆沿两侧交替扬沙，各颗粒按各自的弧线起落。
 * @param p 当前姿态和道具参数。
 * @param result 当前图层表。
 * @returns {void} 无返回值。
 */
export default function toy(p: Record<string, number>, result: Record<string, IPart>): void {
  const alpha = p.ParamPlay;

  result.Basin = {
    point: joint(undefined, 128, 205),
    alpha
  };
  result.SandBath = result.Basin;

  for (let i = 0; i < 6; i++) {
    const phase = (p.ParamBallX + i * .17) % 1;

    const s = i % 2 === 0 ? -1 : 1;

    const lift = 4 * phase * (1 - phase);

    result[`Dust${i}`] = {
      point: joint(undefined, 128 + s * (62 + 41 * phase), 201 - lift * (29 + 8 * (i % 3)), s * 194 * phase, .57 + .43 * lift),
      alpha: alpha * lift
    };
  }
}
