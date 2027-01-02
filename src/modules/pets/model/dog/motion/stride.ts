/** 布丁的四拍步行、对角小跑、低头寻迹和刹停。 */
import type IAvatarProps from "../../../types/avatar/IAvatarProps";
import ease from "../../../utils/math/ease";
import gait from "../../motion/gait";
import step from "../../motion/step";
import pet from "../definition";

/**
 * 支撑足按路线位移锁定，散步时前后脚交错，提速时两条对角腿同步。
 * @param input 试播动作或桌面路线。
 * @param time 物种时钟的秒数。
 * @returns 犬只的足端和躯干参数。
 */
export default function stride(input: IAvatarProps, time: number): Record<string, number> {
  const {
    action, stage
  } = input;

  const slow = action === "walk" || action === "stalk";

  const scent = action === "stalk";

  const rate = action === "run" ? 1.32 : (slow ? .59 : 1);

  const period = action === "stroll" ? .71 : pet.motion.period / rate;

  const clock = time % 3.6;

  const load = ease((clock - .22) / .67) * ease((3.38 - clock) / .64);

  const gain = action === "start" ? load : (action === "stop" ? 1 - load : 1);

  const span = slow ? .78 : 1;

  // 试播按三龄肩高调整摆幅，桌面严格沿路线位移采样以保持接地。
  const strideScale = input.gait ? 1 : [
    .57,
    .81,
    .94
  ][stage];

  const route = gait(input, time, {
    ...pet.motion,
    period,
    stride: pet.motion.stride * span * strideScale
  });

  const walk = (route.period ?? period * 1000) >= 690;

  const stance = walk ? .555 : .51;

  const pace = Math.max(0, Math.min(1, (830 - (route.period ?? period * 1000)) / 320));

  const {
    angle, cycle, scale
  } = route;

  const beat = 2 * angle - .28;

  const pulse = Math.cos(beat);

  const bob = gain * (walk ? -.77 * Math.cos(2 * beat - .48) : -3.13 * pulse);

  const head = (walk ? -2.25 : -3.4) * Math.cos(beat - .58) + .95 * Math.sin(angle);

  const follow = Math.cos(beat - 1.2) * (walk ? .45 : 1);

  const nose = scent ? 1 + .17 * Math.sin(4 * angle) : 0;

  const open = ease((Math.abs(time % 4.25 - 3.8) - .025) / .12);

  const result: Record<string, number> = {
    ParamRun: 1,
    ParamBob: bob + 2 * nose,
    ParamPitch: walk ? -2.81 * pulse * gain + 3 * nose : 0,
    ParamHeadY: 3 + head * .66 * gain + 23 * nose,
    ParamHeadX: 16 + Math.sin(angle) + 7 * nose,
    ParamAngleX: .86,
    ParamAngleY: .025 * bob + .5 * nose,
    ParamAngleZ: 2 - (walk ? 1.76 * pulse * gain : 0),
    ParamEarL: follow * (.8 - .05 * stage),
    ParamEarR: .48 * Math.cos(beat - 1.66) * (.45 + .55 * pace),
    ParamTail: .44 + Math.sin(angle) * (.42 - .05 * stage),
    ParamTailTip: Math.sin(angle - .74) * .69,
    ParamEyeBallX: .46,
    ParamEyeBallY: .1 + .04 * head + .62 * nose,
    ParamEyeLOpen: open,
    ParamEyeROpen: open,
    ParamMouthOpenY: scent ? 0 : .5 + .016 * bob,
    ParamTongue: scent ? 0 : .39 + follow * .08,
    ParamBreath: .14 * Math.sin(2 * angle - 1.2)
  };

  for (const id of [
    "FL",
    "FR",
    "HL",
    "HR"
  ]) {
    const fore = id[0] === "F";

    const near = id[1] === "L";

    const offset = (fore === near ? .5 : 0) + (!fore && walk ? .25 : 0);

    const phase = cycle + stance / 2 - offset;

    const foot = step(phase, stance, scale);

    const lift = foot.lift * gain;

    const height = (fore ? 17 : 15) + (near ? 7 : 0) + 2 * pace;

    const drive = Math.sin(2 * Math.PI * (phase - stance / 2 - .5) + (fore ? .91 : .57));

    const flex = fore ? .34 * foot.lift + 1.02 * foot.tilt : .24 * foot.lift + .83 * foot.tilt + .3 * foot.lift * (1 - foot.lift);

    result[`ParamStep${id}`] = foot.distance * gain + (near ? -8 : 8) * (1 - gain);
    result[`ParamPlant${id}`] = 1;
    result[`ParamLift${id}`] = lift * height;
    result[`ParamTilt${id}`] = flex * gain * (near ? 1 : .74) * 180 / Math.PI;
    result[`ParamFlex${id}`] = lift * (2 - lift);
    result[`ParamPressure${id}`] = foot.pressure * gain;
    result[`Param${fore ? "Shoulder" : "Hip"}${id[1]}`] = gain * drive;
  }

  return result;
}
