/** 从原稿的实色轮廓提取滚动时的支撑凸包和图像重心。 */
import type ISheetPiece from "../types/ISheetPiece";
import type IView from "../types/IView";

/** 单个轮廓点的横纵坐标。 */
type TPoint = [number, number];

/**
 * 按水平坐标单调压入凸包，丢弃内凹点和边上冗余的共线点。
 * @param chain 由左向右或由右向左的单侧凸包。
 * @param point 当前列的实色极值点。
 * @returns {void} 无返回值。
 */
function append(chain: TPoint[], point: TPoint): void {
  while (chain.length > 1) {
    const a = chain[chain.length - 2];

    const b = chain[chain.length - 1];

    const turn = (b[0] - a[0]) * (point[1] - a[1]) - (b[1] - a[1]) * (point[0] - a[0]);

    if (turn > 0) {
      break;
    }

    chain.pop();
  }

  chain.push(point);
}

/**
 * 按纹理坐标把原画点映射到含透明边的单位矩形。
 * @param x 横坐标。
 * @param y 纵坐标。
 * @param width 纹理宽度。
 * @param height 纹理高度。
 * @returns 原点在左上角的 [u, v]。
 */
function pair(x: number, y: number, width: number, height: number): TPoint {
  return [
    Math.round(x * 100_000 / width) / 100_000,
    Math.round(y * 100_000 / height) / 100_000
  ];
}

/**
 * 先在每列保留最上和最下的实色像素，再按顺时针次序合成任意滚动角度可用的接地轮廓。
 * @param part 含两像素透明边的单个姿势。
 * @returns 以透明度作为权重的中心和以局部 UV 表示的凸包。
 */
export default function rollGeometry(part: ISheetPiece): Pick<IView, "center" | "hull"> {
  const {
    width, height, pixels
  } = part;

  let mass = 0;

  let sumX = 0;

  let sumY = 0;

  const upper: TPoint[] = [];

  const lower: TPoint[] = [];

  for (let x = 0; x < width; x++) {
    let top = height;

    let bottom = -1;

    for (let y = 0; y < height; y++) {
      const alpha = pixels[4 * (y * width + x) + 3];

      mass += alpha;
      sumX += (x + .5) * alpha;
      sumY += (y + .5) * alpha;

      if (alpha > 80) {
        top = Math.min(top, y);
        bottom = y;
      }
    }

    if (bottom >= 0) {
      append(upper, [
        x,
        top
      ]);
      append(upper, [
        x + 1,
        top
      ]);
      append(lower, [
        -x,
        bottom + 1
      ]);
      append(lower, [
        -x - 1,
        bottom + 1
      ]);
    }
  }

  const base = lower.toReversed().map(([
    x,
    y
  ]): TPoint => {
    return [
      -x,
      y
    ];
  });

  const hull = [
    ...upper,
    ...base
  ].map(([
    x,
    y
  ]) => {
    return pair(x, y, width, height);
  });

  if (mass === 0 || hull.length < 3) {
    throw new Error("翻滚原画没有可用的支撑轮廓");
  }

  return {
    center: pair(sumX / mass, sumY / mass, width, height),
    hull
  };
}
