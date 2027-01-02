/** 让不同关节用独立的起止时刻和加速区间到达同一个关键姿势。 */
import ease from "../../../utils/math/ease";

/**
 * 在一次动作内先平滑进入、短暂停留，再平滑退出。
 * @param t 动作内时间，单位为秒。
 * @param start 开始时刻，单位为秒。
 * @param peak 达到目标的时刻，单位为秒。
 * @param release 开始退出的时刻，单位为秒。
 * @param end 完全退出的时刻，单位为秒。
 * @returns 当前关键姿势的归一化权重。
 */
export default function pulse(t: number, start: number, peak: number, release: number, end: number): number {
  return ease((t - start) / (peak - start)) * ease((end - t) / (end - release));
}
