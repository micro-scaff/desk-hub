import type {
  TCorners
} from "../types";
import validCorners from "./validCorners";

export default function moveScanCorner(corners: TCorners, index: number, x: number, y: number): TCorners {
  const next: TCorners = [
    ...corners
  ];

  next[index] = {
    x: Math.min(1, Math.max(0, x)),
    y: Math.min(1, Math.max(0, y))
  };

  return validCorners(next) ? next : corners;
}
