/** 定义奶糖模型接收的试播动作和调试参数。 */
import type IPart from "../../rig/types/IPart";
import type TCatAction from "../TCatAction";

/** 这些值只在本次渲染会话内生效。 */
interface ICatInput {
  catAction?: TCatAction;

  /**
   * 仅在显示骨架时接收本帧已求解的猫咪部件，避免调试层另启动动画时钟。
   * @param parts 当前网格使用的投影函数和透明度。
   * @returns {void} 无返回值。
   */
  onCatFrame?: (parts: Record<string, IPart>) => void;
  catDebug?: {
    head?: number;
    eyes?: number;
    open?: number;
    mouth?: number;
    tail?: number;
    paw?: number;
    rig?: boolean;
  };
}

export type { ICatInput as default };
