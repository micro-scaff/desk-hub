/** 林地四足模型接收本物种玩具投影与接触点的接口。 */
import type IPart from "../types/IPart";

/** 支撑脚的展开距离、参与抓握的手掌和旋转角均由物种决定。 */
interface IGrip {
  spread: number;
  rightOnly?: boolean;
  angle?: number;
  showPads?: boolean;
  point: (sign: number) => [number, number];
}

/**
 * 将专属玩具写入模型，并返回与其同步的前掌接触位置。
 * @param p 动作参数。
 * @param out 当前帧的图层表。
 * @returns 本帧的握点与支撑约束。
 */
type TToy = (p: Record<string, number>, out: Record<string, IPart>) => IGrip;

export type { TToy as default };
