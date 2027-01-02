/** 鹦鹉进食时的道具接触和重心变化。 */

/**
 * 逐粒啄食后仰头吞下种子。
 * @param time 本轮动作经过的秒数。
 * @param stage 成长阶段，用于补偿头部比例。
 * @returns 动作和道具的关节值。
 */
export default function feed(time: number, stage: number): Record<string, number> {
  const beat = time * 2 * Math.PI;

  // 快啄两粒后侧头找下一粒。喙离碗时衔起种子，合喙后吞下。
  const cycle = time % 3.2;

  const start = cycle < .55 ? 0 : (cycle < 1.46 ? .55 : 1.46);

  const end = cycle < .55 ? .55 : (cycle < 1.46 ? 1.46 : 3.2);

  const lift = cycle - start;

  const strike = Math.min(lift, end - cycle);

  const peck = Math.max(0, 1 - (strike / .24) ** 2) ** 2;

  const grain = Math.min(1, lift / .05, Math.max(0, (.31 - lift) / .2));

  const dip = .78 + .22 * peck - .21 * Math.max(0, 1 - ((cycle - 2.35) / .62) ** 2) ** 2;

  return {
    ParamFeed: 1,
    ParamGrain: grain,
    ParamAngleY: 0.72 * dip,
    ParamHeadScale: 0.92,
    ParamHeadY: 139 * dip - 78 + stage * 2,
    ParamHeadX: 5 * Math.sin(beat / 3.2),
    ParamPitch: 4 * dip,
    ParamAngleZ: 8 * Math.sin(beat / 1.6) * (1 - peck),
    ParamPlume: .75 * peck - .38 * grain,
    ParamEyeBallY: 0.95,
    ParamMouthOpenY: .95 * peck + .23 * grain * (1 - peck),
    ParamEyeLOpen: 1 - peck,
    ParamEyeROpen: 1 - peck
  };
}
