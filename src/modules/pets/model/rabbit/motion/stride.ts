/** 兔子由前掌接地、腰背压低、长后腿并拢蹬伸构成一次跳步。 */
import type IAvatarProps from "../../../types/avatar/IAvatarProps";
import pet from "../definition";
import gait from "../../motion/gait";
import step from "../../motion/step";
import pulse from "../../../utils/math/pulse";

/**
 * 起步先收后掌，耳根后压，身体离地后再把后脚收到腹下。
 * @param input 角色和路线时钟。
 * @param time 当前动作秒数。
 * @returns 躯干、四肢和头部的关节值。
 */
export default function stride(input: IAvatarProps, time: number): Record<string, number> {
  const {
    action, stage
  } = input;

  const b = time % 4.29;

  const prepare = action === "start" ? pulse(b, 0, .29, .33, .71) : 0;

  const brake = action === "stop" ? pulse(b, .61, .94, 1.09, 1.49) : 0;

  const launch = pulse(b, .29, .93, 3.43, 4.21);

  const hop = action === "start" ? launch : (action === "stop" ? 1 - pulse(b, .58, 1.23, 3.21, 4.29) : 1);

  const pace = {
    walk: .66,
    stroll: .84,
    trot: 1.16,
    stalk: .49
  };

  const speed = pace[action as keyof typeof pace] ?? 1;

  // 卧姿幼兔和成年兔以短跳跟进，少年的后蹬行程较长。
  const strideScale = [
    .49,
    .78,
    .54
  ][stage];

  const {
    cycle, scale, angle
  } = gait(input, time * speed, {
    ...pet.motion,
    stride: pet.motion.stride * strideScale
  });

  const t = cycle - Math.floor(cycle);

  const careful = action === "stalk" || action === "walk";

  const support = careful ? .438 : .307;

  const liftOff = support + .267;

  const flight = Math.max(0, (t - liftOff) / (1 - liftOff));

  const soar = 4 * flight * (1 - flight);

  const lower = Math.sin(Math.PI * Math.min(1, t / liftOff));

  const length = input.gait ? scale : scale * Math.min(1, speed + .1);

  const crouch = prepare + brake;

  const swing = Math.cos(angle - .7);

  const shift = (careful ? .44 : 1) * hop;

  const frame: Record<string, number> = {
    ParamRun: hop,
    ParamJump: -(stage === 1 ? 18 : 15) * soar * shift,
    ParamBob: (6 * lower + 2 * swing) * hop + 6 * crouch,
    ParamPitch: 7 * swing * shift + 5 * brake - 2 * prepare,
    ParamHeadX: 1.1 * Math.sin(angle) * hop + 4 * prepare,
    ParamHeadY: (4 * lower + 2 * swing) * hop + 5 * crouch + (action === "stalk" ? 11 : 0),
    ParamAngleZ: 4 * swing * shift,
    ParamAngleX: .8 * hop,
    ParamEyeBallX: .67,
    ParamEarL: -.52 * Math.sin(angle - .57) * shift + .42 * crouch,
    ParamEarR: -.39 * Math.sin(angle - .97) * shift + .37 * crouch,
    ParamTail: .64 * Math.sin(angle - .43) * hop
  };

  for (const id of [
    "FL",
    "FR",
    "HL",
    "HR"
  ]) {
    const fore = id.startsWith("F");

    const near = id.endsWith("L");

    const foot = step(cycle - (near ? 0 : .042) - (fore ? 0 : .225), support, length);

    const push = Math.sin(Math.PI * flight) ** 2 * (fore ? 4 : 5 * (2 * flight - 1));

    frame[`ParamStep${id}`] = hop * (foot.distance + push + (near ? -3 : 3) * foot.lift);
    frame[`ParamLift${id}`] = hop * foot.lift * (fore ? 17 : 21) * (careful ? .8 : 1);
    frame[`ParamTilt${id}`] = hop * foot.tilt * (fore ? 21 : 33);
    frame[`ParamPressure${id}`] = hop * foot.pressure;
  }

  return frame;
}
