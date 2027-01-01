/**
 * 将归一化录屏标注换算成共享标注画布需要的图形。
 */
import type {
  IShape
} from "@/shared/capture/utils/drawing";

import type {
  IMark
} from "../types";

/**
 * 按当前画面尺寸换算笔迹、字号和文字内边距。
 * @param mark 以录制区域左上角为原点的标注。
 * @param size 标注画布的像素尺寸。
 * @returns 可交给共享画笔和原地文字编辑器的像素图形。
 */
export default function inkShape(mark: IMark, size: Pick<HTMLCanvasElement, "width" | "height">): IShape {
  const scale = size.height / 620;

  const fontSize = Math.max(12, scale * 19);

  return {
    tool: mark.tool === "box" ? "rectangle" : mark.tool,
    text: mark.text,
    color: mark.color,
    lineWidth: Math.max(1, scale * 3),
    fontSize,
    padding: fontSize * 0.2,
    points: mark.points.map(point => {
      return {
        x: point.x * size.width,
        y: point.y * size.height
      };
    })
  };
}
