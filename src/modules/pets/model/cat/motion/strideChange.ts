/** 将起步和停步两段演示放在同一条连续的速度曲线上，骨盆、前掌和尾巴依次换重心。 */
import pulse from "./pulse";

/**
 * 对三次缓动速度曲线积分，在恒速段继续累积行进距离。
 * @param t 演示时间，单位为秒。
 * @param start 加速起点。
 * @param end 达到目标速度的时刻。
 * @returns 折算为恒速行进的秒数。
 */
function progress(t: number, start: number, end: number): number {
  const span = end - start;

  const q = Math.min(1, Math.max(0, (t - start) / span));

  return span * q ** 3 * (1 - .5 * q) + Math.max(0, t - end);
}

/**
 * 根据累计步距推进四爪，停止后保持当前步相，下一轮蓄力时再向前。
 * @param time 当前演示的有效秒数。
 * @param stop 是否先演示刹停。
 * @returns 动作内时间、当前速度和累计步相使用的等效时长。
 */
export default function strideChange(time: number, stop: boolean): { t: number;
gain: number;
elapsed: number; } {
  const t = (time + (stop ? 2.4 : 0)) % 4.8;

  const gain = pulse(t, .31, 1.06, 2.98, 3.62);

  const elapsed = progress(t, .31, 1.06) - progress(t, 2.98, 3.62);

  return {
    t,
    gain,
    elapsed
  };
}
