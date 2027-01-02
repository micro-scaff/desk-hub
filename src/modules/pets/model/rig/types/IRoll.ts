/** 每个物种独立的翻滚时序、朝向、蓄力、四肢和躯干运动。 */

/**
 * 原画按帧中心的顺时针角度定位，首尾姿势以同一方向为基准。
 * times 是三龄完整周期的秒数。beats 为进度、角度、横移、纵向压缩和蹬伸量。
 */
interface IRoll {
  times: number[];
  beats: number[][];
  angles: number[][];
  flex: number[];
}

export type { IRoll as default };
