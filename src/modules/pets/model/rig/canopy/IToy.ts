/** 树栖宠物为玩具动作提供局部重心、握点和道具投影。 */
import type IPart from "../types/IPart";

/** 由支撑位置到目标位置的插值参数和攀爬偏移。 */
interface IContact {
  playX: number;
  playY: number;
  tapX: number;
  tapY: number;
  hipX: number;
  bat: number;
  offsetY: number;
}

/** 玩具和抓握点由物种挂接，公共骨架只负责连接肩腕和髋踝。 */
interface IToy {
  bodyX: number;
  headX: number;
  headY: number;

  /**
   * 根据四肢位置计算支撑点与抓握点。
   * @param p 动作参数。
   * @param fore 是否为前掌。
   * @param sign 近侧为负，远侧为正。
   * @param seatedHipX 原地坐姿的肩髋横坐标。
   * @returns 当前肢体的抓握约束。
   */
  contact: (p: Record<string, number>, fore: boolean, sign: number, seatedHipX: number) => IContact;

  /**
   * 投影当前物种的道具。
   * @param p 动作参数。
   * @param result 接收道具的图层表。
   * @returns {void} 无返回值。
   */
  project: (p: Record<string, number>, result: Record<string, IPart>) => void;
}

export type { IToy as default };
