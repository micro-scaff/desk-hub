import type IAvatarProps from "@/modules/pets/contracts/IAvatarProps";

import gait from "../gait";
import step from "../step";
import type TPetDefinition from "../../species/TPetDefinition";

/**
 * 按实际路线相位计算狐步、雪貂的拱背钻行和小熊猫的交替重步。
 * @param input 漫游时钟及当前物种。
 * @param time 没有路线时的本地预览秒数。
 * @param motion 步态模板、步幅和预览周期。
 * @returns 肩背、眼神、耳尾与四足的姿态。
 */
export default function stride(input: IAvatarProps, time: number, motion: TPetDefinition<"forest">["motion"]): Record<string, number> {
  const ferret = motion.run === "ferret";

  const fox = motion.run === "fox";

  const {
    angle, scale, cycle: turns
  } = gait(input, time, motion);

  const sway = Math.sin(angle);

  const arch = .5 + .5 * Math.cos(angle);

  // 狐狸对角双脚同步离地。仅在两个支撑期之间加入短暂腾空。
  const pair = turns - Math.floor(2 * turns) / 2;

  const jump = fox ? -4 * Math.max(0, 1 - ((pair - .455) / .045) ** 2) ** 2 : 0;

  // 肩背和头部沿整段步相平滑起伏，腾空的位移只计一次。
  const beat = fox ? -Math.cos(2 * angle + .18 * Math.PI) : Math.sin(2 * angle);

  const frame: Record<string, number> = {
    ParamRun: 1,
    ParamArch: ferret ? arch : 0,
    ParamFlex: ferret ? sway : 0,
    ParamJump: jump,
    ParamShift: motion.run === "red-panda" ? 2.3 * sway : 0,
    ParamBob: beat * (fox ? 3.4 : 1.6) - jump,
    ParamPitch: ferret ? 3 * sway : (fox ? 1.5 * sway : 2.3 * Math.cos(2 * angle - .72)),
    ParamHeadY: ferret ? 6 * arch + 1.2 * beat : (fox ? 1 + 2.4 * beat - jump : 3 + 1.5 * beat),
    ParamHeadX: ferret ? -3 * arch : (fox ? 1.5 : 2.5) * sway,
    ParamAngleX: .98,
    ParamAngleZ: (ferret ? 2.8 : 1.8) * sway,
    ParamEyeBallX: .73,
    ParamTail: (ferret ? .47 : (fox ? .65 : 1.02)) * Math.sin(angle - .5),
    ParamTailTip: (fox ? .68 : .95) * Math.sin(angle - 1.12),
    ParamEarL: .18 * Math.cos(angle) + .1 * beat,
    ParamEarR: .19 * Math.cos(angle - .6),
    ParamMouthOpenY: fox ? .44 : 0
  };

  for (const id of [
    "FL",
    "FR",
    "HL",
    "HR"
  ]) {
    const fore = id.startsWith("F");

    const near = id.endsWith("L");

    // 雪貂先伸前足再收腹蹬后腿，两侧错开小半拍。小熊猫四拍重心交替。
    const lag = ferret ? (fore ? 0 : .31) + (near ? 0 : .06) : (fore === near ? .5 : 0) + (fore || fox ? 0 : .22);

    const foot = step(turns - lag, fox ? .41 : (ferret ? .44 : .65), scale);

    frame[`ParamStep${id}`] = foot.distance;
    frame[`ParamLift${id}`] = foot.lift * (ferret ? 12 : (fox ? 20 : 17));
    frame[`ParamTilt${id}`] = foot.tilt * (fore ? 23 : 35);
    frame[`ParamPressure${id}`] = foot.pressure;
  }

  return frame;
}
