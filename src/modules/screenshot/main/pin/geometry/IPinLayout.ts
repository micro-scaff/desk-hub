import type {
  Rectangle
} from "electron";

/** 窗口使用桌面逻辑坐标。缩放比例单独保存，滚轮连续缩放时不累计整数取整误差。 */
interface IPinLayout {
  bounds: Rectangle;
  scale: number;
}

export type { IPinLayout as default };
