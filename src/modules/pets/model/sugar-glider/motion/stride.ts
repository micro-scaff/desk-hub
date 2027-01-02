/** 蜜袋鼯在离地后展膜，前掌接地前收回飞膜。 */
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
    walk: 1.13,
    stalk: 1.37,
    stroll: .91,
    trot: .75
  };

  const short = action === "trot";

  const low = [
    "walk",
    "stalk",
    "stroll"
  ].includes(action ?? "");

  const wind = pulse(time % 4.64, 0, 1.16, 3.24, 4.51);

  const gain = action === "start" ? wind : (action === "stop" ? 1 - wind : 1);

  const span = low ? .32 : (short ? .68 : 1);

  // 低伏步、短跳和滑翔的支撑距离与相位配套，着地时脚尖才能抵消路线位移。
  const {
    cycle: phase, scale
  } = gait(input, time, {
    ...pet.motion,
    period: periods[action ?? ""] ?? pet.motion.period,
    stride: pet.motion.stride * span * (low ? .53 : .61 + .065 * stage)
  });

  const t = phase - Math.floor(phase);

  const angle = t * 2 * Math.PI;

  const support = low ? .63 : .15;

  const hindDelay = .14;

  const farDelay = .03;

  // 最后一只后掌离地后才开始腾空和伸展，避免蹬地时滑步。
  const launch = hindDelay + farDelay + support;

  const u = low ? 0 : Math.max(0, (t - launch) / (1 - launch));

  const air = 4 * u * (1 - u) * gain;

  // 关节伸展到七成后飞膜才露出，短跳时只展开到半透明。
  const glide = Math.sin(Math.min(1, air * 1.11) * Math.PI / 2) ** 2 * (short ? .83 : 1);

  const fall = t < launch ? gain * Math.sin(t / launch * Math.PI) : 0;

  const tip = gain * Math.cos(angle - .26);

  const stride: Record<string, number> = {
    ParamRun: 1,
    ParamJump: -air * (short ? 22 : 42 - stage),
    ParamBob: (low ? 2 : 6) * fall - 1.2 * air,
    ParamPitch: (low ? 3 : 7) * tip - 24 * glide,
    ParamAngleX: .82 - .49 * glide,
    ParamAngleZ: 4 * tip + 1.2 * glide,
    ParamHeadY: 4 * fall + 2 * tip + (action === "stalk" ? 16 : -3 * glide),
    ParamEyeBallX: .72,
    ParamWind: glide * Math.sin(angle - 1),
    ParamEarL: .18 * Math.sin(angle - .43) - .43 * glide,
    ParamEarR: .23 * Math.sin(angle - .92) - .45 * glide,
    ParamTail: -.61 * Math.sin(angle - .74) + .29 * glide,
    ParamTailTip: -.84 * Math.sin(angle - 1.54),
    ParamGlide: glide
  };

  for (const id of [
    "FL",
    "FR",
    "HL",
    "HR"
  ]) {
    const fore = id[0] === "F";

    // 抓握攀行时对侧掌先固定，跳起后在空中将四肢打开。
    const near = id.endsWith("L");

    const anchor = (fore === near ? .5 : 0) + (fore ? 0 : .14);

    const offset = low ? anchor : (fore ? 0 : hindDelay) + (near ? 0 : farDelay);

    const foot = step(t - offset, support, scale);

    const spread = (id[1] === "R" ? 3 : -3) * foot.lift;

    stride[`ParamLift${id}`] = gain * foot.lift * (fore ? 18 : 30) * (low ? .61 : 1);
    stride[`ParamStep${id}`] = gain * (foot.distance + spread);
    stride[`ParamPressure${id}`] = gain * foot.pressure;
    stride[`ParamTilt${id}`] = gain * 28 * foot.tilt;
  }

  return stride;
}
