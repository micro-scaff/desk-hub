import type IAvatarProps from "@/modules/pets/contracts/IAvatarProps";

import gait from "../gait";
import step from "../step";
import type TPetDefinition from "../../species/TPetDefinition";

/**
 * 路线前进的距离决定落脚时间。松鼠用后腿蹬跳，蜜袋鼯在腾空期展开飞膜再收肢。
 * @param input 当前物种和路线相位。
 * @param time 无路线预览时的动画秒数。
 * @param motion 步态模板、步幅和预览周期。
 * @returns 躯干、头、尾和四脚的位置、受力和转角。
 */
export default function stride(input: IAvatarProps, time: number, motion: TPetDefinition<"canopy">["motion"]): Record<string, number> {
  const glider = motion.run === "sugar-glider";

  const {
    cycle: phase, scale
  } = gait(input, time, motion);

  const t = phase - Math.floor(phase);

  const angle = t * 2 * Math.PI;

  const support = glider ? .15 : .3;

  const hindDelay = glider ? .14 : .215;

  const farDelay = .03;

  // 最后一只后掌离地后才开始腾空和伸展，避免蹬地时滑步。
  const launch = hindDelay + farDelay + support;

  const u = Math.max(0, (t - launch) / (1 - launch));

  const air = 4 * u * (1 - u);

  const glide = glider ? Math.sin(Math.min(1, air * 1.11) * Math.PI / 2) ** 2 : 0;

  const launchReach = glider ? 0 : Math.sin(u * Math.PI) ** 2;

  const fall = t < launch ? Math.sin(t / launch * Math.PI) : 0;

  const tip = Math.cos(angle - .2);

  const stride: Record<string, number> = {
    ParamRun: 1,
    ParamJump: -air * (glider ? 41 : 27),
    ParamBob: 6 * fall - 1.2 * air,
    ParamPitch: 7 * tip - 24 * glide,
    ParamAngleX: .82 - .49 * glide,
    ParamAngleZ: 4 * tip + 1.2 * glide,
    ParamHeadY: 5 * fall + 2 * tip,
    ParamEyeBallX: .72,
    ParamWind: glide * Math.sin(angle - 1),
    ParamEarL: .31 * Math.sin(angle - .5) - .28 * air,
    ParamEarR: .25 * Math.sin(angle - 1) - .24 * air,
    ParamTail: -.74 * Math.sin(angle - .65),
    ParamTailTip: -.8 * Math.sin(angle - 1.3),
    ParamGlide: glide
  };

  for (const id of [
    "FL",
    "FR",
    "HL",
    "HR"
  ]) {
    const fore = id[0] === "F";

    const offset = (fore ? 0 : hindDelay) + (id[1] === "R" ? farDelay : 0);

    const foot = step(t - offset, support, scale);

    const spread = (id[1] === "R" ? 3 : -3) * foot.lift;

    stride[`ParamLift${id}`] = foot.lift * (fore ? 18 : (glider ? 30 : 21));
    stride[`ParamStep${id}`] = foot.distance + spread + launchReach * (fore ? 5 : 5 * (2 * u - 1));
    stride[`ParamPressure${id}`] = foot.pressure;
    stride[`ParamTilt${id}`] = 28 * foot.tilt;
  }

  return stride;
}
