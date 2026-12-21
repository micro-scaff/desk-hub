import type {
  IPoint,
  IRect
} from "../geometry";

export default function rotatePoint(p: IPoint, box: IRect, degrees = 0): IPoint {
  if (!degrees) {
    return p;
  }

  const theta = (degrees * Math.PI) / 180;

  const x = box.x + box.width / 2;

  const y = box.y + box.height / 2;

  const c = Math.cos(theta);

  const s = Math.sin(theta);

  return {
    x: x + (p.x - x) * c - (p.y - y) * s,
    y: y + (p.x - x) * s + (p.y - y) * c
  };
}
