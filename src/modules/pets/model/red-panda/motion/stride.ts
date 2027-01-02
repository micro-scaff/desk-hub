/** 小熊猫始终保留支点，左右移重时环尾反向保持平衡。 */
import type IAvatarProps from "../../../types/avatar/IAvatarProps";
import gait from "../../motion/gait";
import pulse from "../../../utils/math/pulse";
import step from "../../motion/step";
import pet from "../definition";

/**
 * 小熊猫始终保留支点，左右移重时环尾反向保持平衡。
 * @param input 试播动作、成长阶段与外部路线。
 * @param time 当前动作经过的秒数。
 * @returns 当前步态的脊柱、头部和四肢参数。
 */
export default function stride(input: IAvatarProps, time: number): Record<string, number> {
  const {
    action, stage
  } = input;

  const speeds: Record<string, number> = {
    walk: 1.42,
    stalk: 1.67,
    stroll: 1.09,
    trot: .84
  };

  const period = speeds[action ?? ""] ?? pet.motion.period;

  // 按三龄掌底间距缩短长支撑段，保留沉稳的重心转移。
  const strideScale = [
    .54,
    .58,
    .69
  ][stage];

  const {
    cycle, scale, angle
  } = gait(input, time, {
    ...pet.motion,
    stride: pet.motion.stride * strideScale,
    period
  });

  const heavy = .82 + .16 * stage;

  const low = action === "stalk";

  const lean = pulse(time % 4.2, .21, 1.24, 2.92, 4.09);

  const gain = action === "start" ? lean : (action === "stop" ? 1 - lean : 1);

  const shift = Math.sin(angle) * gain;

  const beat = Math.sin(2 * angle) * gain;

  const p: Record<string, number> = {
    ParamRun: 1,
    ParamShift: 2.3 * heavy * shift,
    ParamBob: 1.6 * beat + (low ? 4 : 0),
    ParamPitch: 2.3 * gain * Math.cos(2 * angle - .72),
    ParamHeadY: 3 + 1.5 * beat + (low ? 22 : 0),
    ParamHeadX: 2.5 * shift,
    ParamAngleX: .98,
    ParamAngleZ: 1.8 * shift,
    ParamEyeBallX: .73,
    ParamEyeBallY: low ? .65 : .1,
    ParamTail: 1.02 * Math.sin(angle - .5) * heavy,
    ParamTailTip: .95 * Math.sin(angle - 1.12),
    ParamEarL: .18 * Math.cos(angle) + .1 * beat,
    ParamEarR: .19 * Math.cos(angle - .6)
  };

  // 行进越慢，越长时间保持三掌支撑。后掌在同侧前掌离地后再跟进。
  const support = period > 1 ? .72 : .65;

  for (const id of [
    "FL",
    "FR",
    "HL",
    "HR"
  ]) {
    const fore = id.startsWith("F");

    const lag = (fore === id.endsWith("L") ? .5 : 0) + (fore ? 0 : .22);

    const foot = step(cycle - lag, support, scale * (period > 1 ? .78 : 1));

    p[`ParamStep${id}`] = gain * foot.distance + (1 - gain) * (id.endsWith("L") ? -9 : 9);
    p[`ParamLift${id}`] = gain * foot.lift * (low ? 12 : 17);
    p[`ParamTilt${id}`] = gain * foot.tilt * (fore ? 23 : 35);
    p[`ParamPressure${id}`] = gain * foot.pressure;
  }

  return p;
}
