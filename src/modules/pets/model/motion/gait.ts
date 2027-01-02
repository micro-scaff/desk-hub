/** 把桌面路线或预览时间换算成步态参数。 */
import type IAvatarProps from "../../types/avatar/IAvatarProps";
import type TPetDefinition from "../../species/TPetDefinition";

interface IGait {
  scale: number;
  cycle: number;
  angle: number;
  period?: number;
}

/**
 * 路线以位移驱动步态，预览以动作周期驱动。按起步速度选定步幅和四足时差，中途调速只改变步频。
 * @param input 路线和暂停状态。
 * @param time 预览经过的秒数。
 * @param motion 步幅倍数及预览周期。
 * @param short 是否限制短足宠物的最高起步频率。
 * @returns 实际步幅、累计周期、弧度及起步周期（毫秒）。
 */
export default function gait(input: IAvatarProps, time: number, motion: TPetDefinition["motion"], short = false): IGait {
  const route = input.paused || input.reduced ? undefined : input.gait;

  const period = route?.initialPeriod ?? route?.period;

  const scale = short && period ? Math.max(motion.stride, Math.min(.66, 210 / period)) : motion.stride;

  const cycle = route ? route.phase() / (2 * Math.PI * scale) : time / motion.period;

  return {
    scale,
    cycle,
    angle: 2 * Math.PI * cycle,
    period
  };
}
