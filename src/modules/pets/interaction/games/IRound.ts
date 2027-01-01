/**
 * 每个游戏共用的临时回合上下文。
 */
import type IGameHub from "./IGameHub";
import type gameField from "./gameField";

/**
 * 局内逻辑只负责向面板报告本局结果和演出动作。
 */
interface IRound extends Pick<IGameHub, "kind" | "friend" | "reduced" | "react"> {
  field: ReturnType<typeof gameField>;

  /**
   * 显示短暂结果并关闭本场游戏。
   * @param message 已本地化的结局文案。
   * @returns {void} 无返回值。
   */
  complete: (message: string) => void;
}

export type { IRound as default };
