/** 蛇身向前展开后传递侧向波，吻部与脊线取同一截面。 */
import type IAvatarProps from "../../../types/avatar/IAvatarProps";
import ease from "../../../utils/math/ease";
import gait from "../../motion/gait";
import pet from "../definition";
import slither from "./slither";

/**
 * 途中变速不改变蛇身波长。启动从颈部展开，结束时收拢腹部后再垂尾。
 * @param input 当前阶段、试播意图及实际路线。
 * @param time 本次动作有效秒数。
 * @returns 连续的体波、头部、视线和蛇信参数。
 */
export default function stride(input: IAvatarProps, time: number): Record<string, number> {
  const {
    stage, action
  } = input;

  const start = action === "start";

  const stop = action === "stop";

  const low = action === "stalk";

  const gain = start ? ease((time - .19) / 1.24) : (stop ? 1 - ease((time - .5) / 1.62) : 1);

  const rate = action === "run" ? 1.39 : (action === "trot" ? 1.16 : 1);

  const slow = action === "walk" ? .72 : (low ? .53 : 1);

  const wave = gait(input, time * rate * slow, pet.motion).angle;

  const strength = gain * (low ? .68 : 1);

  const travel = {
    ParamRun: gain,
    ParamWaveSin: strength * Math.sin(wave),
    ParamWaveCos: strength * Math.cos(wave)
  };

  const {
    head, point
  } = slither(travel);

  const nod = (1 - gain) * Math.sin(3.8 * time);

  const peek = Math.max(0, Math.cos(2.28 * time)) ** 6;

  return {
    ...travel,
    ParamHeadX: (head - 132) * gain + 4 * nod,
    ParamHeadY: (point(head, 0)[1] - 98) * gain + 4 * nod + (low ? 5 : 0),
    ParamAngleX: gain,
    ParamEyeBallX: gain,
    ParamEyeBallY: low ? .43 : 0,
    ParamAngleZ: 5 * gain * Math.cos(wave) + 4 * nod,
    ParamTail: Math.sin(wave - 1.24) * (1 - .07 * stage),
    ParamTongue: peek * (.78 + .22 * Math.cos(18 * time))
  };
}
