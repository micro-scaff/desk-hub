import type IShape from "./IShape";
import type {
  IRect
} from "../geometry";
import isFreehand from "./isFreehand";

/**
 * 建立矩形、椭圆或手绘区域的单一路径，避免半透明笔迹交叠处重复着色。
 * @param context 用于构建路径的绘图上下文。
 * @param mark 指定轮廓类型、轨迹和笔宽的标注。
 * @param box 非手绘区域的边界矩形。
 * @returns {void} 留下当前路径，供调用方填充或裁剪。
 */
export default function paintRegion(context: CanvasRenderingContext2D, mark: IShape, box: IRect): void {
  context.beginPath();

  if (isFreehand(mark)) {
    const r = mark.lineWidth / 2;

    let [
      prev
    ] = mark.points;

    for (const p of mark.points) {
      const angle = Math.atan2(p.y - prev.y, p.x - prev.x);

      const x = Math.sin(angle) * r;

      const y = -Math.cos(angle) * r;

      context.moveTo(prev.x + x, prev.y + y);
      context.lineTo(p.x + x, p.y + y);
      context.lineTo(p.x - x, p.y - y);
      context.lineTo(prev.x - x, prev.y - y);
      context.closePath();
      context.moveTo(p.x + r, p.y);
      context.arc(p.x, p.y, r, 0, 2 * Math.PI);
      prev = p;
    }

    return;
  }

  const {
    x, y, width, height
  } = box;

  if (mark.tool === "lens" || mark.region === "ellipse" || mark.region === "circle") {
    context.ellipse(x + width / 2, y + height / 2, width / 2, height / 2, 0, 0, Math.PI * 2);
  } else {
    context.rect(x, y, width, height);
  }
}
