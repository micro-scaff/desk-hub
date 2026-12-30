import type IPoint from "../types/IPoint";
import type TCorners from "../types/TCorners";

function area(a: IPoint, b: IPoint, c: IPoint): number {
  return (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);
}

function append(hull: IPoint[], x: number, y: number): void {
  const tip = {
    x,
    y
  };

  while (hull.length > 1 && area(hull[hull.length - 2], hull[hull.length - 1], tip) <= 0) {
    hull.pop();
  }

  hull.push(tip);
}

/**
 * 由连通区域的上下边界构建凸包，逐步移除面积影响最小的拐点。
 * @param indices 区域内像素在整幅图像中的一维索引。
 * @param width 整幅图像的像素宽度。
 * @param height 整幅图像的像素高度。
 * @returns 按纸张方向排列的四角像素坐标，无法形成四边形时返回空值。
 */
export default function regionCorners(indices: Int32Array, width: number, height: number): TCorners | null {
  const top = new Int32Array(width).fill(height);

  const bottom = new Int32Array(width).fill(-1);

  for (const index of indices) {
    const x = index % width;

    const y = Math.floor(index / width);

    top[x] = Math.min(top[x], y);
    bottom[x] = Math.max(bottom[x], y);
  }

  const upper: IPoint[] = [];

  const lower: IPoint[] = [];

  for (let x = 0; x < width; x++) {
    if (top[x] >= height) {
      continue;
    }

    append(upper, x, top[x]);
    append(upper, x + 1, top[x]);
  }

  for (let x = width - 1; x >= 0; x--) {
    if (bottom[x] < 0) {
      continue;
    }

    append(lower, x + 1, bottom[x] + 1);
    append(lower, x, bottom[x] + 1);
  }

  // 每次移除损失面积最小的拐点，保留倾斜或梯形纸张的四个主角点。
  const hull = [
    ...upper,
    ...lower
  ];

  while (hull.length > 4) {
    let smallest = Infinity;

    let remove = 0;

    for (let i = 0; i < hull.length; i++) {
      const loss = area(hull[(i + hull.length - 1) % hull.length], hull[i], hull[(i + 1) % hull.length]);

      if (loss < smallest) {
        smallest = loss;
        remove = i;
      }
    }

    hull.splice(remove, 1);
  }

  if (hull.length !== 4) {
    return null;
  }

  // 选取最接近正向的顶边，使横版与竖版原图均不额外旋转。
  let best = -Infinity;

  let start = 0;

  for (let i = 0; i < 4; i++) {
    const a = hull[i];

    const b = hull[(i + 1) % 4];

    const c = hull[(i + 2) % 4];

    const d = hull[(i + 3) % 4];

    const score = b.x + c.x - a.x - d.x + c.y + d.y - a.y - b.y;

    if (score > best) {
      best = score;
      start = i;
    }
  }

  return [
    hull[start],
    hull[(start + 1) % 4],
    hull[(start + 2) % 4],
    hull[(start + 3) % 4]
  ];
}
