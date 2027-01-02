/** 松鼠前掌先接地，重心移向后足后蹬伸。 */
import type IAvatarProps from "../../../types/avatar/IAvatarProps";
import gait from "../../motion/gait";
import pulse from "../../../utils/math/pulse";
import step from "../../motion/step";
import pet from "../definition";

/**
 * 从连续行进距离计算起跳、收肢和落地。
 * @param input 姿态、年龄与路线。
 * @param time 试播时间，单位为秒。
 * @returns 头身、尾梢和四足姿态。
 */
export default function stride(input: IAvatarProps, time: number): Record<string, number> {
  const {
    action, stage
  } = input;

  const periods: Record<string, number> = {
    walk: .99,
    stroll: .82,
    trot: .69,
    stalk: 1.28
  };

  // 立姿缩短蹬地行程，四足展开的少年期才做长距离跳跃。
  const strideScale = [
    .54,
    .77,
    .58
  ][stage];

  const {
    cycle: phase, scale
  } = gait(input, time, {
    ...pet.motion,
    stride: pet.motion.stride * strideScale,
    period: periods[action ?? ""] ?? pet.motion.period
  });

  const short = action === "walk" || action === "stroll";

  const low = action === "stalk";

  const wind = pulse(time % 3.54, .11, .73, 2.46, 3.33);

  const gain = action === "start" ? wind : (action === "stop" ? 1 - wind : 1);

  const span = low ? .43 : (short ? .68 : 1);

  const t = phase - Math.floor(phase);

  const angle = t * 2 * Math.PI;

  const support = low ? .58 : .3;

  const hindDelay = .215;

  const farDelay = .03;

  // 最后一只后掌离地后才开始腾空和伸展，避免蹬地时滑步。
  const launch = hindDelay + farDelay + support;

  const u = low ? 0 : Math.max(0, (t - launch) / (1 - launch));

  const air = 4 * u * (1 - u) * gain;

  const launchReach = Math.sin(u * Math.PI) ** 2 * gain;

  const fall = t < launch ? gain * Math.sin(t / launch * Math.PI) : 0;

  const tip = gain * Math.cos(angle - .2);

  const stride: Record<string, number> = {
    ParamRun: 1,
    ParamJump: -air * (short ? 15 : 28 - stage),
    ParamBob: 6 * fall - 1.2 * air,
    ParamPitch: 7 * tip,
    ParamAngleX: .82,
    ParamAngleZ: 4 * tip,
    ParamHeadY: 5 * fall + 2 * tip + (low ? 19 : 0),
    ParamEyeBallX: .72,
    ParamEarL: .31 * Math.sin(angle - .5) - .28 * air,
    ParamEarR: .25 * Math.sin(angle - 1) - .24 * air,
    ParamTail: -(.55 + .19 * gain) * Math.sin(angle - .65),
    ParamTailTip: -(.54 + .26 * gain) * Math.sin(angle - 1.3)
  };

  for (const id of [
    "FL",
    "FR",
    "HL",
    "HR"
  ]) {
    const fore = id[0] === "F";

    const offset = low ? (fore === (id[1] === "L") ? .5 : 0) + (fore ? 0 : .21) : (fore ? 0 : hindDelay) + (id[1] === "R" ? farDelay : 0);

    const foot = step(t - offset, support, scale * span);

    const spread = (id[1] === "R" ? 3 : -3) * foot.lift;

    stride[`ParamLift${id}`] = gain * foot.lift * (fore ? 18 : 21);
    stride[`ParamStep${id}`] = gain * (foot.distance + spread) + launchReach * (fore ? 5 : 5 * (2 * u - 1));
    stride[`ParamPressure${id}`] = gain * foot.pressure;
    stride[`ParamTilt${id}`] = gain * 28 * foot.tilt;
  }

  return stride;
}
