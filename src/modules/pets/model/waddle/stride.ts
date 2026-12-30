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

  const hop = chick ? Math.max(0, 1 - ((cycle % 1 - .7) / .245) ** 2) : 0;

  const sway = Math.sin(angle - .16) * (1 - slide);

  const pulse = Math.cos(2 * angle) * (1 - slide);

  const dip = Math.sin(angle - .69) * (1 - slide);

  const wing = chick ? 14 : (penguin ? 22 : 18);

  const p: Record<string, number> = {
    ParamRun: 1,
    ParamSlide: slide,
    ParamJump: -15 * hop,
    ParamShift: -(chick ? 4 : 7) * sway,
    ParamBob: (chick ? 4 : 2.7) * pulse + 2 * slide,
    ParamPitch: 3 - (penguin ? 10 : 7) * sway,
    ParamHeadX: (chick ? 9 : 14) - 7 * sway + 33 * slide,
    ParamHeadY: (penguin ? 9 : 7) + 3 * pulse + 61 * slide,
    ParamHeadScale: .92 - .13 * slide,
    ParamAngleX: .83,
    ParamAngleZ: -5 * dip + 8 * slide,
    ParamEyeBallX: .67,
    ParamTail: .62 * dip,
    ParamWing: 32 * hop + wing + 7 * pulse + 35 * slide,
    ParamFan: 15 * dip + 6 * slide,
    ParamPlume: .52 * Math.sin(2 * angle - .6)
  };

  for (const side of [
    "L",
    "R"
  ]) {
    const position = cycle + (side === "L" ? 0 : (chick ? .04 : .5));

    const foot = step(position, chick ? .44 : .555, scale);

    // 滑行时收脚，两侧交替拍水。
    p[`ParamStep${side}`] = foot.distance * (1 - slide);
    p[`ParamLift${side}`] = foot.lift * (chick ? 5 : 11) * (1 - slide) + slide * (20 + (side === "L" ? 1 : -1) * 6 * Math.cos(angle));
    p[`ParamTilt${side}`] = 25 * foot.tilt;
  }

  return p;
}
