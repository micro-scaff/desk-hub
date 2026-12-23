import type {
  IPoint
} from "@/shared/utils/geometry";

import type {
  TPetKind
} from "../types";
import type planRun from "./planRun";

/**
 * 沿底边往返，给另一只宠物预留半屏，窄屏时缩短路线。
 * @param kind 决定所在的角落。
 * @param start 上次落脚点。
 * @param width 可移动宽度。
 * @param size 宠物容器宽度。
 * @returns 最长两个身位的水平路线。
 */
export default function planQuiet(kind: TPetKind, start: IPoint, width: number, size: number): ReturnType<typeof planRun> {
  const corner = kind === "cat" ? 0 : 1;

  const distance = Math.min(Math.max(0, (width - size) / 2), size * (0.8 + Math.random() * 0.8));

  const step = distance / Math.max(1, width);

  const end = {
    x: start.x === corner ? Math.abs(corner - step) : corner,
    y: 1
  };

  return {
    end,
    facing: end.x > start.x ? "right" : "left",
    duration: Math.max(1000, Math.abs(end.x - start.x) * width / 0.1),
    points: [
      start,
      end
    ]
  };
}
