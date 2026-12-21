import type IShape from "./IShape";
import type {
  IRect
} from "../geometry";
import isFreehand from "./isFreehand";

/** 轨迹由同向矩形和圆帽构成单个路径，半透明笔迹自交处只合成一次。 */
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
