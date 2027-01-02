/** 为整腿蒙皮提供按需采样的调试锚点。 */
import type IPart from "../../rig/types/IPart";

/** 仅四条腿的上段持有整腿的投影入口。 */
interface ILegPart extends IPart {

  /**
   * 沿原画测得的骨轴取四个当前帧坐标。
   * @returns 肩髋、肘膝、腕跗、掌心的显示位置。
   */
  joints: () => [number, number][];
}

export type { ILegPart as default };
