/** 在物种独立标定的关键节拍之间连续求解角度、重心、蓄力和蹬腿。 */
import type IRoll from "../types/IRoll";

/**
 * 采用同号斜率的调和平均值，停顿处减速，避免转身时先倒退再前进。
 * @param beats 时间百分比、角度、位移、压力和蹬伸量的控制点。
 * @param i 取样关键点序号。
 * @param field 需要插值的分量。
 * @returns 归一化时间轴上的速度。
 */
function slope(beats: number[][], i: number, field: number): number {
  const a = beats[i - 1];

  const b = beats[i];

  const c = beats[i + 1];

  if (!a || !c) {
    return 0;
  }

  const left = (b[field] - a[field]) / (b[0] - a[0]);

  const right = (c[field] - b[field]) / (c[0] - b[0]);

  return left * right <= 0 ? 0 : 2 * left * right / (left + right);
}

/**
 * 按真实秒数循环，首尾的速度、接触姿态和关节状态一致。
 * @param roll 独立物种翻滚曲线。
 * @param stage 成长阶段。
 * @param seconds 本次翻滚已播放的秒数。
 * @returns 周期进度、已转角度、横移、压缩和蹬伸量。
 */
export default function rollBeat(roll: IRoll, stage: number, seconds: number): number[] {
  const {
    times, beats
  } = roll;

  const phase = (seconds / times[stage]) % 1;

  let i = 0;

  while (i < beats.length - 2 && beats[i + 1][0] <= phase) {
    i++;
  }

  const a = beats[i];

  const b = beats[i + 1];

  const span = b[0] - a[0];

  const t = (phase - a[0]) / span;

  return a.map((start, field) => {
    if (field === 0) {
      return phase;
    }

    const u = slope(beats, i, field) * (1 - t);

    const v = slope(beats, i + 1, field) * t;

    return start + (b[field] - start) * t * t * (3 - 2 * t) + (u - v) * span * t * (1 - t);
  });
}
