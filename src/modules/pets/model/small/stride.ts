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

  const wheel = input.pose === "play";

  const {
    cycle, scale
  } = gait(input, time, motion, true);

  const t = cycle - Math.floor(cycle);

  const angle = t * 2 * Math.PI;

  const support = hop ? (chin ? .277 : .307) : (pig ? .64 : .55);

  const hindDelay = hop ? (rabbit ? .225 : .192) : (pig ? .22 : .11);

  const farDelay = .042;

  const launch = hindDelay + farDelay + support;

  const u = hop ? Math.max(0, (t - launch) / (1 - launch)) : 0;

  const air = 4 * u * (1 - u);

  // 前掌着地后屈肘缓冲，压力移到后腿，蹬离地面时重新伸直。
  const land = hop && t < launch ? Math.sin(Math.PI * t / launch) : 0;

  // 后掌离地后先向后蹬，再收向腹部，为下一次落地做准备。
  const reach = Math.sin(Math.PI * u) ** 2;

  // 短步时在前后掌交接受力的中点压低身体，跑轮沿用匀速节拍。
  const beat = hop ? Math.cos(angle - .7) : Math.cos(2 * angle - (wheel ? 0 : hindDelay * Math.PI * 2));

  const frame: Record<string, number> = {
    ParamRun: 1,
    ParamJump: -air * (rabbit ? 18 : 29),
    ParamBob: land * (chin ? 7 : 6) + beat * (hop ? 2 : 1.8),
    ParamPitch: hop ? (chin ? 5 : 7) * beat : (pig ? 3 : 1.7) * Math.sin(angle),
    ParamHeadX: Math.sin(angle) * (pig ? 3.3 : 1.1),
    ParamHeadY: (hop ? land * 4 : 2) + 2 * beat,
    ParamAngleZ: pig ? 3 * Math.sin(angle - .3) : (hop ? 4 : 2) * beat,
    ParamAngleX: .8,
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

    const lag = hop ? (near ? 0 : farDelay) : (fore === near ? .5 : 0);

    const foot = step(t - lag - (fore ? 0 : hindDelay), support, scale);

    const kick = fore ? (rabbit ? 4 : 0) : 5 * (2 * u - 1);

    const spread = hop ? (near ? -3 : 3) * foot.lift : 0;

    // 近侧掌越过远侧支撑掌时，额外抬起以补偿地面投影的高差。
    const raise = wheel ? 10 : (near ? 18 : 12);

    frame[`ParamStep${id}`] = foot.distance + reach * kick + spread;
    frame[`ParamLift${id}`] = foot.lift * (hop ? (fore ? 17 : 21) : raise);
    frame[`ParamTilt${id}`] = foot.tilt * (fore ? 21 : 33);
    frame[`ParamPressure${id}`] = foot.pressure;
  }

  return frame;
}
