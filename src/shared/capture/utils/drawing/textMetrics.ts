import type IShape from "./IShape";

const measure = typeof document === "undefined" ? null : document.createElement("canvas").getContext("2d");

interface IMetrics {
  font: string;
  lines: string[];
  lineHeight: number;
  padding: number;
  width: number;
  height: number;
}

export default function textMetrics(mark: IShape): IMetrics {
  const scale = mark.scale ?? 1;

  const size = (mark.fontSize ?? 18) * scale;

  const font = `500 ${size}px system-ui, sans-serif`;

  const padding = ((mark.padding ?? 4) + (mark.outlineWidth ?? 0) / 2) * scale;

  const lines = mark.text?.split("\n") ?? [
    ""
  ];

  const lineHeight = size * 1.4;

  let width = size;

  for (const line of lines) {
    if (measure) {
      measure.font = font;
      width = Math.max(width, measure.measureText(line).width);
    } else {
      width = Math.max(width, line.length * size);
    }
  }

  return {
    font,
    lines,
    lineHeight,
    padding,
    width: width + 2 * padding,
    height: lineHeight * lines.length + 2 * padding
  };
}
