/** 将单宠和多宠的动作描述与实际动画时钟分离。 */
import type {
  LucideIcon
} from "lucide-react";

import type IPoint from "../../types/geometry/IPoint";
import type IActor from "./IActor";
import type ICue from "./ICue";

/** 轻量图标和双宠演出使用的透明原画。 */
type TProp = LucideIcon | "winged-heart" | "blue-butterfly" | "gift-box" | "star-cookie";

/** 排演宠物与装饰道具的统一接口。 */
interface IStage {

  /**
   * 安排一个角色动作，位移都是相对本场起点。
   * @param actor 出演者。
   * @param at 延迟毫秒数。
   * @param duration 动作毫秒数。
   * @param cue 动作内容。
   * @returns {void} 无返回值。
   */
  act: (actor: IActor, at: number, duration: number, cue: ICue) => void;

  /**
   * 安排不接受点击的道具。
   * @param icon 道具图形。
   * @param at 延迟毫秒数。
   * @param duration 展示毫秒数。
   * @param from 起点。
   * @param to 终点。
   * @param color 主题色。
   * @param size 图案宽度，单位像素。
   * @param via 可选的等时间隔途经点，重复同一点可以停留。
   * @returns {void} 无返回值。
   */
  prop: (icon: TProp, at: number, duration: number, from: IPoint, to: IPoint, color: string, size: number, via?: IPoint[]) => void;
}

export type { IStage as default };
