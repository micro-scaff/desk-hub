/** 狐狸缓行时交替留足，疾行时两组对角腿轮流落地。 */
import type IAvatarProps from "../../../types/avatar/IAvatarProps";
import gait from "../../motion/gait";
import pulse from "../../../utils/math/pulse";
import step from "../../motion/step";
import pet from "../definition";

/**
 * 狐狸缓行时交替留足，疾行时两组对角腿轮流落地。
 * @param input 试播动作、成长阶段与外部路线。
 * @param time 当前动作经过的秒数。
 * @returns 当前步态的脊柱、头部和四肢参数。
 */
export default function stride(input: IAvatarProps, time: number): Record<string, number> {
  const {
    action, stage
  } = input;

  const slow = [
    "walk",
    "stalk",
    "stroll"
  ].includes(action ?? "");

  const sense = action === "stalk";

  const speeds: Record<string, number> = {
    walk: 1.19,
    stalk: 1.38,
    stroll: .84,
    trot: .63
  };

  const period = speeds[action ?? ""] ?? pet.motion.period;

  // 卧身幼狐和盘尾成年狐缩短支撑行程，成长期长腿放开步幅。
  const strideScale = [
    .61,
    .9,
    .56
  ][stage];

  const {
    cycle, scale, angle
  } = gait(input, time, {
    ...pet.motion,
    stride: pet.motion.stride * strideScale,
    period
  });

  const drive = pulse(time % 3.65, .24, .89, 2.52, 3.49);

  const gain = action === "start" ? drive : (action === "stop" ? 1 - drive : 1);

  const sway = Math.sin(angle);

  const pair = cycle - Math.floor(2 * cycle) / 2;

  const jump = slow ? 0 : -4 * gain * Math.max(0, 1 - ((pair - .455) / .045) ** 2) ** 2;

  const beat = -Math.cos(2 * angle + .18 * Math.PI) * gain;

  const low = sense ? 1 + .22 * Math.cos(3 * angle) : 0;

  const p: Record<string, number> = {
    ParamRun: 1,
    ParamJump: jump,
    ParamBob: 3.4 * beat - jump + 7 * low,
    ParamPitch: 1.5 * sway * gain + 6 * low,
    ParamHeadY: 1 + 2.4 * beat - jump + 26 * low,
    ParamHeadX: 1.5 * sway + 1.4 * low,
    ParamAngleX: .98,
    ParamAngleZ: 1.8 * sway,
    ParamEyeBallX: .73,
    ParamEyeBallY: .68 * low,
    ParamTail: (.71 - .06 * stage) * Math.sin(angle - .5) - .18 * low,
    ParamTailTip: .68 * Math.sin(angle - 1.12),
    ParamEarL: .18 * Math.cos(angle) + .1 * beat,
    ParamEarR: .19 * Math.cos(angle - .6),
    ParamMouthOpenY: slow ? .06 : .44
  };

  for (const id of [
    "FL",
    "FR",
    "HL",
    "HR"
  ]) {
    const fore = id.startsWith("F");

    const diagonal = fore === id.endsWith("L") ? .5 : 0;

    const lag = diagonal + (!fore && slow ? .24 : 0);

    const foot = step(cycle - lag, slow ? .59 : .41, scale * (slow ? .73 : 1));

    p[`ParamStep${id}`] = gain * foot.distance + (1 - gain) * (id.endsWith("L") ? -9 : 9);
    p[`ParamLift${id}`] = gain * foot.lift * (sense ? 13 : 20);
    p[`ParamTilt${id}`] = gain * foot.tilt * (fore ? 23 : 35);
    p[`ParamPressure${id}`] = gain * foot.pressure;
  }

  return p;
}
