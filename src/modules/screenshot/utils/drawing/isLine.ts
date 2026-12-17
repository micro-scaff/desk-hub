export default function isLine(tool: unknown): boolean {
  return typeof tool === "string" && [
    "line",
    "arrow",
    "polyline"
  ].includes(tool);
}
