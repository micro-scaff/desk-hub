import type IPoint from "../types/IPoint";
import type TCorners from "../types/TCorners";

interface ILine {
  a: IPoint;
  b: IPoint;
}

function median(values: number[]): number {
  values.sort((a, b) => {
    return a - b;
  });

  return values[Math.floor(values.length / 2)];
}

/**
 * 沿候选边寻找最明显的亮度突变，用中位数剔除文字和相邻杂物，再拟合直线。
 * @param a 边线的起点。
 * @param b 边线的终点。
 * @param tone 用于搜索边缘的亮度数据。
 * @param width 图像宽度。
 * @param height 图像高度。
 * @returns 基于有效边缘采样点拟合的直线。
 */
function fit(a: IPoint, b: IPoint, tone: Uint8Array, width: number, height: number): ILine {
  const dx = b.x - a.x;

  const dy = b.y - a.y;

  const length = Math.hypot(dx, dy);

  const nx = -dy / length;

  const ny = dx / length;

  const radius = Math.max(4, Math.round(Math.min(width, height) * 0.04));

  const points: IPoint[] = [];

  for (let i = 0; i < 40; i++) {
    const t = (i + 2.5) / 44;

    const x = a.x + t * dx;

    const y = a.y + t * dy;

    let best = 4;

    let offset = 0;

    for (let k = -radius; k <= radius; k++) {
      const u = x + k * nx;

      const v = y + k * ny;

      if (u >= 1 && u < width - 1 && v >= 1 && v < height - 1) {
        const inside = tone[Math.floor(v + ny) * width + Math.floor(u + nx)];

        const outside = tone[Math.floor(v - ny) * width + Math.floor(u - nx)];

        const strength = Math.abs(inside - outside) / (1 + Math.abs(k) / radius);

        if (inside > 90 && strength > best) {
          best = strength;
          offset = k;
        }
      }
    }

    if (best > 4) {
      points.push({
        x: t,
        y: offset
      });
    }
  }

  if (points.length < 20) {
    return {
      a,
      b
    };
  }

  const slopes: number[] = [];

  for (const p of points) {
    for (const q of points) {
      if (q.x - p.x > 0.2) {
        slopes.push((q.y - p.y) / (q.x - p.x));
      }
    }
  }

  const slope = median(slopes);

  const offset = median(points.map(point => {
    return point.y - slope * point.x;
  }));

  const aligned = points.filter(point => {
    return Math.abs(point.y - slope * point.x - offset) <= 1.5;
  });

  if (aligned.length < 20) {
    return {
      a,
      b
    };
  }

  // 略微内收，避免桌面颜色混入边缘像素。
  const shift = offset + 0.6;

  return {
    a: {
      x: a.x + shift * nx,
      y: a.y + shift * ny
    },
    b: {
      x: b.x + (shift + slope) * nx,
      y: b.y + (shift + slope) * ny
    }
  };
}

function intersect(first: ILine, second: ILine): IPoint {
  const {
    a, b
  } = first;

  const dx = second.b.x - second.a.x;

  const dy = second.b.y - second.a.y;

  const divisor = (b.x - a.x) * dy - (b.y - a.y) * dx;

  const t = ((second.a.x - a.x) * dy - (second.a.y - a.y) * dx) / divisor;

  return {
    x: a.x + t * (b.x - a.x),
    y: a.y + t * (b.y - a.y)
  };
}

/**
 * 根据纸张内外的亮度变化拟合四条边，用相邻边的交点修正角点。
 * @param corners 候选纸张区域的四角像素坐标。
 * @param tone 按行排列的纸张亮度值。
 * @param width 亮度图的像素宽度。
 * @param height 亮度图的像素高度。
 * @returns 保持原排列顺序的四个交点，坐标单位为像素。
 */
export default function refineCorners(corners: TCorners, tone: Uint8Array, width: number, height: number): TCorners {
  const edges = corners.map((point, index) => {
    return fit(point, corners[(index + 1) % 4], tone, width, height);
  });

  return edges.map((edge, index) => {
    return intersect(edges[(index + 3) % 4], edge);
  }) as TCorners;
}
