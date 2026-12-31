import type IAvatarProps from "@/modules/pets/contracts/IAvatarProps";

import gait from "../gait";
import step from "../step";
import type TPetDefinition from "../../species/TPetDefinition";
import ease from "../ease";

/**
 * 按实际路程求左右脚的支撑期与摆动期，企鹅每隔几步由双脚蹬地转入腹滑。
 * @param input 桌面路线相位、物种和暂停状态。
 * @param time 没有路线的动作预览时间。
 * @param motion 步态模板、步幅和预览周期。
 * @returns 交替摆腿、重心偏移、翅膀和颈部姿态。
 */
export default function stride(input: IAvatarProps, time: number, motion: TPetDefinition<"waddle">["motion"]): Record<string, number> {
  const penguin = motion.run === "penguin";

  const chick = motion.run === "chick";

  const {
    cycle, angle, scale
  } = gait(input, time, motion);

  const glide = cycle % 5;

  const slide = penguin ? ease((glide - 2.1) / .54) * ease((4.75 - glide) / .66) : 0;

  // 小鸡先后落脚再蹬地。只在两脚都收起时跳跃，让起跳和落地的竖直速度连续。
  const support = chick ? .38 : .56;

  const delay = chick ? support : .5;

  const left = step(cycle, support, scale);

  const right = step(cycle - delay, support, scale);

  const takeoff = support + delay;

  const hop = chick ? Math.sin(Math.PI * Math.max(0, cycle % 1 - takeoff) / (1 - takeoff)) ** 2 : 0;

  const walk = 1 - slide;

  const sway = (left.pressure - right.pressure) * walk;

  const pulse = (chick ? 1 - 2 * (left.pressure + right.pressure) : Math.cos(2 * angle - .32)) * walk;

  const dip = Math.sin(angle - .57) * walk;

  const wing = chick ? 9 : (penguin ? 15 : 11);

  const p: Record<string, number> = {
    ParamRun: 1,
    ParamSlide: slide,
    ParamJump: -12 * hop,
    ParamShift: -(chick ? 2 : 4) * sway - 2 * slide,
    ParamBob: 2 * pulse - 6 * walk - 3 * slide,
    ParamPitch: 3 - (penguin ? 6 : 4) * sway,
    ParamHeadX: (chick ? 7 : 11) - 3 * sway + 36 * slide,
    ParamHeadY: 2 + 1.6 * pulse + 54 * slide,
    ParamAngleX: .78,
    ParamAngleZ: -3 * dip + 7 * slide,
    ParamEyeBallX: .67,
    ParamTail: .48 * dip,
    ParamWing: 27 * hop + wing + 3 * pulse + 38 * slide,
    ParamFan: 9 * dip + 6 * slide,
    ParamPlume: .37 * Math.sin(2 * angle - .6)
  };

  for (const side of [
    "L",
    "R"
  ]) {
    const near = side === "L";

    const foot = near ? left : right;

    const height = (chick ? 8 : 10) + (near ? 4 : 0);

    // 滑行时收脚，脚蹼交替摆动。
    p[`ParamStep${side}`] = foot.distance * walk;
    p[`ParamLift${side}`] = foot.lift * height * walk + slide * (20 + (near ? 6 : -6) * Math.cos(angle));
    p[`ParamTilt${side}`] = 27 * foot.tilt;
  }

  return p;
}
