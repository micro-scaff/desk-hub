import type IShape from "./IShape";

export default function isFreehand(mark: IShape): boolean {
  return mark.tool === "pen" || ((mark.tool === "marker" || mark.tool === "eraser") && (mark.region ?? "free") === "free");
}
