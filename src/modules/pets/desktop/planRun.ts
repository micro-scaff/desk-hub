/**
 * 在桌面可用范围内规划一段弧形跑动，坐标均表示去掉角色尺寸后可移动距离的比例。
 */
import kinds from "@/modules/pets/species/kinds";
import type {
  IPoint
} from "@/shared/utils/geometry";
import {
  clamp
} from "@/shared/utils/geometry";

import type {
  TPetKind
} from "../types";

interface IRun {
  end: IPoint;
  facing: "left" | "right";
  duration: number;
  points: IPoint[];
}

/**
 * 同侧的停留区域上下错开，途中分别向上、下方绕弧，减少相互遮挡。
 * @param kind 物种标识。
 * @param start 上一段的终点。
 * @param width 水平方向可移动的像素数。
 * @param height 垂直方向可移动的像素数。
 * @returns 终点、朝向、时长（毫秒）和二次贝塞尔曲线上的采样点。
 */
export default function planRun(kind: TPetKind, start: IPoint, width: number, height: number): IRun {
  const right = start.x < 0.5;

  // 共用同一时钟，每隔一段时间交换停留区域，让单只宠物也能走遍四角。
  const swap = Math.floor(performance.now() / 24_000) % 2 === 1;

  const index = kinds.indexOf(kind);

  const upper = index % 2 === 0;

  const top = upper === (swap ? !right : right);

  const inset = 0.02 + Math.random() * 0.28;

  const lane = 0.03 + (Math.floor(index / 2) + Math.random() * 0.7) * 0.46 / Math.ceil(kinds.length / 2);

  const end = {
    x: right ? 1 - inset : inset,
    y: top ? lane : 1 - lane
  };

  const bend = upper ? Math.random() * 0.35 : 1 - Math.random() * 0.35;

  const points: IPoint[] = [];

  for (let step = 0; step <= 12; step++) {
    const t = step / 12;

    const remaining = 1 - t;

    points.push({
      x: remaining * start.x + t * end.x,
      y: remaining ** 2 * start.y + 2 * remaining * t * bend + t ** 2 * end.y
    });
  }

  const distance = Math.hypot((end.x - start.x) * width, (end.y - start.y) * height);

  const speed = 0.16 + Math.random() * 0.08;

  return {
    end,
    facing: right ? "right" : "left",
    duration: clamp(distance / speed, 1700, 12_000),
    points
  };
}
