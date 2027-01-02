/** 为赴约和回程预留与实际步程匹配的时间。 */
import clamp from "../../utils/math/clamp";

/**
 * 保留近距离的起停节拍，长距离参考步态的最低周期（每 320 毫秒前进 0.6 个身位）。
 * @param steps 按宠物自身尺寸换算的行程。
 * @param returning 是否正在返回漫游起点。
 * @returns 单程时间，单位毫秒；超宽屏上最多占用 7 秒。
 */
export default function travelTime(steps: number, returning = false): number {
  const nearby = returning ? clamp(steps * 710, 450, 2250) : clamp(steps * 850, 320, 2300);

  return Math.round(Math.max(nearby, Math.min(7000, steps * 320 / .6)));
}
