/** 龟足四拍慢爬，腹甲和颈部随各支撑脚的落点微微起伏。 */
import type IAvatarProps from "../../../types/avatar/IAvatarProps";
import ease from "../../../utils/math/ease";
import gait from "../../motion/gait";
import step from "../../motion/step";
import pet from "../definition";

/**
 * 单脚摆动，其余三脚支撑。低伏时降低头颈，快爬时增加节奏而保持稳固。
 * @param input 当前成长阶段、试播动作与路线。
 * @param time 试播经过的秒数。
 * @returns 龟足落点、背甲角度及头尾振幅。
 */
export default function crawl(input: IAvatarProps, time: number): Record<string, number> {
  const {
    action, stage
  } = input;

  const low = action === "stalk";

  const start = action === "start";

  const stop = action === "stop";

  const gain = start ? ease((time - .23) / .97) : (stop ? 1 - ease((time - .73) / 1.1) : 1);

  const quick = action === "run" ? 1.52 : (action === "trot" ? 1.24 : 1);

  const rate = action === "walk" ? .71 : (low ? .61 : 1);

  const {
    angle, scale, cycle
  } = gait(input, time * quick * rate, {
    ...pet.motion,
    stride: pet.motion.stride * (.615 + .045 * stage * stage)
  });

  const rock = Math.sin(2 * angle) * gain;

  const lean = gain * (1 - gain) * (stop ? 1 : -1);

  const result: Record<string, number> = {
    ParamRun: gain,
    ParamPitch: -1.55 * rock + 6 * lean,
    ParamTail: Math.sin(angle - .76) * (.37 - .04 * stage),
    ParamBob: -.9 * rock ** 2,
    ParamHeadX: (11 + 3.2 * Math.sin(angle - .5)) * gain + 9 * lean,
    ParamHeadY: (10 - 1.8 * Math.sin(2 * angle - .6)) * gain + 14 * lean + (low ? 13 : 0),
    ParamAngleX: .68 * gain,
    ParamAngleZ: (3 + 1.5 * Math.sin(angle - .71)) * gain,
    ParamEyeBallX: .78 * gain,
    ParamEyeBallY: low ? .77 : .14
  };

  for (const [
    index,
    id
  ] of [
      "HL",
      "FL",
      "HR",
      "FR"
    ].entries()) {
    const foot = step(cycle - index / 4, .75, scale * gain);

    const height = (id[0] === "F" ? 8 : 7) + (id[1] === "L" ? 5 : 0);

    result[`ParamStep${id}`] = foot.distance;
    result[`ParamLift${id}`] = foot.lift * height * gain;
  }

  return result;
}
