import type IAvatarProps from "@/modules/pets/contracts/IAvatarProps";

import gait from "../gait";
import step from "../step";
import type TPetDefinition from "../../species/TPetDefinition";

/**
 * 兔子和龙猫前掌先着地，后掌蹬地，再短暂腾空。仓鼠和豚鼠用四足短步交替支撑。
 * @param input 漫游的实际相位和物种。
 * @param time 未提供路线时钟时的预览秒数。
 * @param motion 步态模板、步幅和预览周期。
 * @returns 每只脚相对髋部的偏移量以及对应的脊柱和尾巴运动。
 */
export default function stride(input: IAvatarProps, time: number, motion: TPetDefinition<"small">["motion"]): Record<string, number> {
  const rabbit = motion.run === "rabbit";

  const chin = motion.run === "chinchilla";

  const pig = motion.run === "guinea-pig";

  const hop = rabbit || chin;

  const {
    cycle, scale
  } = gait(input, time, motion, true);

  const t = cycle - Math.floor(cycle);

  const angle = t * 2 * Math.PI;

  const leap = rabbit ? .21 : .239;

  const air = hop ? Math.max(0, 1 - ((t - 1 + leap) / leap) ** 2) : 0;

  const land = hop ? Math.sin(Math.PI * Math.min(1, t / .33)) ** 2 : 0;

  const beat = hop ? Math.cos(angle - .7) : Math.cos(2 * angle);

  const frame: Record<string, number> = {
    ParamRun: 1,
    ParamJump: -air * (rabbit ? 18 : 29),
    ParamBob: land * (chin ? 8 : 4) + beat * (hop ? 3 : 1.8),
    ParamPitch: hop ? (chin ? 5 : 10) * beat : (pig ? 4.5 : 1.7) * Math.sin(angle),
    ParamHeadX: Math.sin(angle) * (pig ? 3.3 : 1.1),
    ParamHeadY: hop ? land * 5 + 4 * beat : 12 + 2 * beat,
    ParamAngleZ: pig ? 5 * Math.sin(angle - .3) : (hop ? 6 : 2) * beat,
    ParamAngleX: .96,
    ParamEyeBallX: .67,
    ParamEarL: (rabbit ? -.52 : .23) * Math.sin(angle - .57),
    ParamEarR: (rabbit ? -.39 : .19) * Math.sin(angle - .97),
    ParamTail: Math.sin(angle - .43) * .64,
    ParamTailTip: Math.sin(angle - 1) * (chin ? .84 : .6)
  };

  for (const id of [
    "FL",
    "FR",
    "HL",
    "HR"
  ]) {
    const fore = id.startsWith("F");

    const near = id.endsWith("L");

    const paws = fore ? 0 : (rabbit ? .225 : .192);

    const trot = fore ? 0 : (pig ? .22 : .11);

    const lag = hop ? paws + (near ? 0 : .042) : (fore === near ? .5 : 0) + trot;

    const support = hop ? (chin ? .277 : .307) : (pig ? .64 : .55);

    const foot = step(t - lag, support, scale);

    const kick = rabbit ? air * air * (fore ? 13 : -12) : 0;

    frame[`ParamStep${id}`] = foot.distance + kick;
    frame[`ParamLift${id}`] = foot.lift * (hop ? (fore ? 14 : 18) : 10);
    frame[`ParamTilt${id}`] = foot.tilt * (fore ? 21 : 33);
    frame[`ParamPressure${id}`] = foot.pressure;
  }

  return frame;
}
