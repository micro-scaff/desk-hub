import type TAnnotation from "./TAnnotation";

export default function translateMark(mark: TAnnotation, dx: number, dy: number): TAnnotation {
  if (mark.tool === "watermark") {
    return {
      ...mark,
      bounds: {
        ...mark.bounds,
        x: mark.bounds.x + dx,
        y: mark.bounds.y + dy
      }
    };
  }

  return {
    ...mark,
    points: mark.points.map(point => {
      return {
        x: point.x + dx,
        y: point.y + dy
      };
    }),
    sample: mark.sample && {
      x: mark.sample.x + dx,
      y: mark.sample.y + dy
    }
  };
}
