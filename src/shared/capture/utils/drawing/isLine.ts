/**
 * 判断工具是否采用线段或折线路径。
 * @param tool 需要检查的工具标识。
 * @returns 直线、箭头或折线工具返回真。
 */
export default function isLine(tool: unknown): boolean {
  return typeof tool === "string" && [
    "line",
    "arrow",
    "polyline"
  ].includes(tool);
}
