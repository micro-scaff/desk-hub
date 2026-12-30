import type TAnnotation from "./TAnnotation";

/**
 * 按相同位移平移标注点列、放大镜取样中心或水印范围。
 * @param mark 要平移的原始标注。
 * @param dx 原图上的水平像素位移。
 * @param dy 原图上的垂直像素位移。
 * @returns 平移后的标注副本。
 */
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
