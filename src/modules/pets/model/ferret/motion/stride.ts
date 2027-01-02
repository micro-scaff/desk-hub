/** 雪貂的前爪探路、双后掌扣地和脊柱屈伸。 */
import type IAvatarProps from "../../../types/avatar/IAvatarProps";
import gait from "../../motion/gait";
import pulse from "../../../utils/math/pulse";
import step from "../../motion/step";
import pet from "../definition";

/**
 * 雪貂的前爪探路、双后掌扣地和脊柱屈伸。
 * @param input 试播动作、成长阶段与外部路线。
 * @param time 当前动作经过的秒数。
 * @returns 当前步态的脊柱、头部和四肢参数。
 */
export default function stride(input: IAvatarProps, time: number): Record<string, number> {
  const {
    action, stage
  } = input;

  const sneak = action === "stalk";

  const speeds: Record<string, number> = {
    walk: .81,
    stalk: .93,
    stroll: .56,
    trot: .44
  };

  const rate = speeds[action ?? ""] ?? pet.motion.period;

  // 低伏和叠尾时缩短行程，先抬后爪再向前探掌。
  const strideScale = [
    .51,
    .81,
    .55
  ][stage];

  const {
    cycle, scale, angle
  } = gait(input, time, {
    ...pet.motion,
    stride: pet.motion.stride * strideScale,
    period: rate
  });

  const bend = .5 + .5 * Math.cos(angle);

  const sway = Math.sin(angle);

  const wind = pulse(time % 3.2, .07, .62, 2.46, 3.07);

  const gain = action === "start" ? wind : (action === "stop" ? 1 - wind : 1);

  const arch = gain * (sneak ? .37 : 1) * bend;

  const response = 1.13 - .11 * stage;

  const beat = gain * Math.sin(2 * angle);

  const p: Record<string, number> = {
    ParamRun: 1,
    ParamArch: arch,
    ParamFlex: sway * gain,
    ParamBob: 1.6 * beat + (sneak ? 6 : 0),
    ParamPitch: 3 * sway * gain,
    ParamHeadY: 6 * arch + 1.2 * beat + (sneak ? 19 : 0),
    ParamHeadX: -3 * arch,
    ParamAngleX: .98,
    ParamAngleZ: 2.8 * sway * gain,
    ParamEyeBallX: .73,
    ParamEyeBallY: sneak ? .72 : .23,
    ParamSniff: sneak ? Math.sin(angle * 3) : .36 * beat,
    ParamTail: .47 * response * Math.sin(angle - .5),
    ParamTailTip: .95 * response * Math.sin(angle - 1.12),
    ParamEarL: .18 * Math.cos(angle) + .1 * beat,
    ParamEarR: .19 * Math.cos(angle - .6)
  };

  // 钻行时几乎贴地，慢行改为先后脚交错，再加速为前掌同探、后足收拢发力。
  const walking = sneak || action === "walk";

  for (const id of [
    "FL",
    "FR",
    "HL",
    "HR"
  ]) {
    const fore = id.startsWith("F");

    const lead = fore ? 0 : .31;

    const lag = id.endsWith("L") ? 0 : (walking ? .49 : .06);

    const foot = step(cycle - lead - lag, walking ? .61 : .44, scale * (walking ? .7 : 1));

    p[`ParamStep${id}`] = gain * foot.distance;
    p[`ParamLift${id}`] = gain * foot.lift * (sneak ? 8 : 12);
    p[`ParamTilt${id}`] = gain * foot.tilt * (fore ? 23 : 35);
    p[`ParamPressure${id}`] = gain * foot.pressure;
  }

  return p;
}
