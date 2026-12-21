import type {
  IRect
} from "../geometry";

export default function rotateCanvas(context: CanvasRenderingContext2D, box: IRect, degrees = 0): void {
  if (!degrees) {
    return;
  }

  const x = box.x + box.width / 2;

  const y = box.y + box.height / 2;

  context.translate(x, y);
  context.rotate((degrees * Math.PI) / 180);
  context.translate(-x, -y);
}
