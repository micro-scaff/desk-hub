import type IAvatarProps from "@/shared/avatar/IAvatarProps";

/**
 * 兔子和龙猫前掌先着地，后掌蹬地，再短暂腾空。仓鼠和豚鼠用四足短步交替支撑。
 * @param input 漫游的实际相位和物种。
 * @param time 未提供路线时钟时的预览秒数。
 * @returns 每只脚相对髋部的偏移量以及对应的脊柱和尾巴运动。
 */
export default function stride(input: IAvatarProps, time: number): Record<string, number> {
  const rabbit = input.kind === "rabbit";

  const hop = rabbit || input.kind === "chinchilla";

  const route = input.reduced || input.paused ? undefined : input.gait;

  const strideLength = hop ? (rabbit ? .82 : .69) : (input.kind === "hamster" ? .34 : .42);

  // 以出发速度选取约 0.21 秒以上的短足步幅。缩放途中仅改变步频，避免切换支撑脚。
  const scale = route ? Math.max(strideLength, Math.min(.66, 210 / (route.initialPeriod ?? route.period))) : strideLength;

  const cycle = route ? route.phase() / (2 * Math.PI * scale) : time / (hop ? .62 : .355);

  const t = cycle - Math.floor(cycle);

  const angle = t * 2 * Math.PI;

  const air = hop ? Math.max(0, 1 - ((t - .795) / .205) ** 2) : 0;

  const land = hop ? Math.sin(Math.PI * Math.min(1, t / .33)) ** 2 : 0;

  const beat = hop ? Math.cos(angle - .7) : Math.cos(2 * angle);

  const frame: Record<string, number> = {
    ParamRun: 1,
    ParamJump: -air * (rabbit ? 21 : 18),
    ParamBob: land * 5 + beat * (hop ? 3 : 1.8),
    ParamPitch: hop ? 8 * beat : 2 * Math.sin(angle),
    ParamHeadX: Math.sin(angle) * 1.1,
    ParamHeadY: hop ? land * 5 + 4 * beat : 12 + 2 * beat,
    ParamAngleZ: (hop ? 6 : 2) * beat,
    ParamAngleX: .96,
    ParamEyeBallX: .67,
    ParamEarL: (hop ? -.41 : .19) * Math.sin(angle - .57),
    ParamEarR: (hop ? -.33 : .14) * Math.sin(angle - .97),
    ParamTail: Math.sin(angle - .43) * .64,
    ParamTailTip: Math.sin(angle - 1) * .6
  };

  for (const id of [
    "FL",
    "FR",
    "HL",
    "HR"
  ]) {
    const fore = id.startsWith("F");

    const near = id.endsWith("L");

    const lag = hop ? (fore ? 0 : .235) + (near ? 0 : .042) : (fore === near ? .5 : 0) + (fore ? 0 : .18);

    const phase = t - lag - Math.floor(t - lag);

    const support = hop ? .307 : .565;

    const swing = Math.max(0, (phase - support) / (1 - support));

    const shift = swing * swing * (3 - 2 * swing);

    const lift = Math.sin(swing * Math.PI) ** 2;

    // 支撑脚与路线反向等速移动，回摆两端与接地速度连续。
    frame[`ParamStep${id}`] = 256 * .6 * scale * (support / 2 - phase + shift);
    frame[`ParamLift${id}`] = lift * (hop ? (fore ? 14 : 18) : 10);
    frame[`ParamTilt${id}`] = lift * (fore ? 21 : 33) * Math.cos(swing * Math.PI);
    frame[`ParamPressure${id}`] = Math.sin(Math.PI * Math.min(1, phase / support)) ** 2;
  }

  return frame;
}
