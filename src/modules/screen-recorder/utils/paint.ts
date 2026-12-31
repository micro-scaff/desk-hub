import type {
  IMark
} from "../types";

/**
 * 在选区预览或录制画布上绘制归一化标注。
 * @param canvas 目标透明画布。
 * @param marks 本次标注操作。
 * @returns {void} 无返回值。
 */
export default function paint(canvas:HTMLCanvasElement, marks:IMark[]):void {
  const ctx = canvas.getContext("2d");

  if(!ctx) {
    return;
  }

  const {
    width, height
  } = canvas;

  const scale = Math.max(1, height / 620);

  ctx.clearRect(0, 0, width, height);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  function draw(mark:IMark, ctx:CanvasRenderingContext2D):void {
    const points = mark.points.map(p => {
      return {
        x: p.x * width,
        y: p.y * height
      };
    });

    const [
      first
    ] = points;

    const last = points.at(-1);

    if(!first || !last) {
      return;
    }

    ctx.strokeStyle = mark.color;
    ctx.fillStyle = mark.color;
    ctx.lineWidth = scale * 3;
    const path = new Path2D();

    path.moveTo(first.x, first.y);

    switch(mark.tool) {
      case "pen": {
        for(const point of points) {
          path.lineTo(point.x, point.y);
        }

        break;
      }
      case "arrow": {
        const angle = Math.atan2(last.y - first.y, last.x - first.x);

        path.lineTo(last.x, last.y);

        for(const a of [
          angle - 0.45,
          angle + 0.45
        ]) {
          path.moveTo(last.x, last.y);
          path.lineTo(last.x - 15 * scale * Math.cos(a), last.y - 15 * scale * Math.sin(a));
        }

        break;
      }
      case "box": { path.rect(first.x, first.y, last.x - first.x, last.y - first.y);

        break;
      }
      default: { ctx.font = `bold ${ scale * 19 }px sans-serif`;ctx.fillText(mark.text, first.x, first.y);

        break;
      }
    }

    ctx.stroke(path);
  }

  for(const mark of marks) {
    draw(mark, ctx);
  }
}
