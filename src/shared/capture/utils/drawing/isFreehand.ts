import type IShape from "./IShape";

/**
 * 判断标注是否按连续采样的手绘轨迹绘制。
 * @param mark 包含工具和区域模式的标注。
 * @returns 画笔或自由绘制模式的荧光笔、橡皮擦返回真。
 */
export default function isFreehand(mark: IShape): boolean {
  return mark.tool === "pen" || ((mark.tool === "marker" || mark.tool === "eraser") && (mark.region ?? "free") === "free");
}
