/**
 * 记录滚动截图选区与所在显示器，采集前按显示器编号匹配原图。
 */
import type {
  Rectangle
} from "electron";

/**
 * 滚动截图的目标显示器编号及该屏原图上的像素选区。
 */
interface IScrollRegion {
  box: Rectangle;
  displayId: number;
}

export type { IScrollRegion as default };
