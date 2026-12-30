import type {
  Rectangle
} from "electron";

/**
 * 贴图窗口的全局逻辑边界与独立缩放比例，避免连续缩放累积取整误差。
 */
interface IPinLayout {
  bounds: Rectangle;
  scale: number;
}

export type { IPinLayout as default };
