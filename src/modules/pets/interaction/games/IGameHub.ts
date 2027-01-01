/**
 * 游戏面板只使用当前可互动的宠物和同伴，不直接写入养成档案。
 */
import type {
  TPetKind
} from "../../types";
import type {
  TGame
} from "../memory";

/**
 * 桌面控制器提供的单局入口，位移以发起宠物开局时的位置为原点。
 */
interface IGameHub {
  kind: TPetKind;
  friend?: TPetKind;
  anchor: HTMLElement;
  reduced: boolean;
  initial?: TGame;

  /**
   * 让角色作出暂时反应，结束后回到原位。
   * @param pose 身体姿势。
   * @param durationMs 整段来回动作的毫秒数。
   * @param dx 水平偏移像素。
   * @param dy 垂直偏移像素。
   * @param friend 是否由同伴执行。
   * @returns {void} 无返回值。
   */
  react: (pose: "idle" | "pet" | "run" | "play" | "stretch" | "rest", durationMs: number, dx?: number, dy?: number, friend?: boolean) => void;

  /**
   * 收起游戏，只有完成回合才记下偏好。
   * @param played 可选的已玩游戏。
   * @returns {void} 无返回值。
   */
  finish: (played?: TGame) => void;
}

export type { IGameHub as default };
