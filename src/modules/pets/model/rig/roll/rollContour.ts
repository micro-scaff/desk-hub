/** 以重心为原点对齐相邻姿态的轮廓，收腿和舒展时保持肢体体积连续。 */
import type IRollView from "../types/IRollView";

const count = 48;

const tau = 2 * Math.PI;

const cache = new WeakMap<IRollView, number[]>();

/**
 * 求重心射线与凸包各边所在直线的最近正向交点。
 * @param view 以画幅百分比记录的外轮廓和重心。
 * @returns 从正右方起顺时针的等角度距离表。
 */
function profile(view: IRollView): number[] {
  const existing = cache.get(view);

  if (existing) {
    return existing;
  }

  const {
    center, box, hull
  } = view;

  const samples = Array.from({
    length: count
  }, (_value, index) => {
    const a = tau * index / count;

    const dx = Math.cos(a);

    const dy = Math.sin(a);

    let radius = Infinity;

    for (const [
      i,
      p
    ] of hull.entries()) {
      const q = hull[(i + 1) % hull.length];

      const tx = (q[0] - p[0]) * box[2];

      const ty = (q[1] - p[1]) * box[3];

      const cross = dx * ty - dy * tx;

      if (Math.abs(cross) < 1e-6) {
        continue;
      }

      const d = ((p[0] - center[0]) * box[2] * ty - (p[1] - center[1]) * box[3] * tx) / cross;

      if (d > 0) {
        radius = Math.min(radius, d);
      }
    }

    return Number.isFinite(radius) ? radius : 1;
  });

  cache.set(view, samples);

  return samples;
}

/**
 * 取虹膜相对重心的位置和它在该方向轮廓半径中的占比。
 * @param view 分镜与可见眼睛标注。
 * @param radii 当前分镜的等角轮廓。
 * @returns 眼睛在重心局部的坐标、轮廓半径与距离占比。
 */
function landmark(view: IRollView, radii: number[]): number[] | undefined {
  const eye = view.material?.eyes?.[0];

  if (!eye) {
    return undefined;
  }

  const x = (eye[0] - view.center[0]) * view.box[2];

  const y = (eye[1] - view.center[1]) * view.box[3];

  const d = radii[Math.round(count * (1 + Math.atan2(y, x) / tau)) % count];

  return [
    x,
    y,
    d,
    Math.hypot(x, y) / d
  ];
}

/**
 * 把相邻原画对齐到相同的躯体角度后，计算各方向的伸缩曲线。
 * @param view 当前实际采样的原画。
 * @param other 相邻原画。
 * @param difference 两张原画各自的自然姿态夹角，单位为弧度。
 * @param fraction 对相邻姿态的靠近程度。
 * @returns 输入相对重心的坐标，返回径向缩放比例。
 */
export default function rollContour(view: IRollView, other: IRollView, difference: number, fraction: number): (x: number, y: number) => number {
  const current = profile(view);

  const next = profile(other);

  const face = landmark(view, current);

  const target = landmark(other, next);

  const delta = face && target ? fraction * Math.max(-.26, Math.min(.26, target[3] - face[3])) : 0;

  const ratios = current.map((radius, i) => {
    const j = i + count * (1 + difference / tau);

    const lower = Math.floor(j);

    const a = next[lower % count];

    const b = next[(lower + 1) % count];

    const ratio = (a + (b - a) * (j - lower)) / radius;

    return 1 + fraction * Math.max(-.45, Math.min(.65, ratio - 1));
  });

  return (x, y) => {
    const n = (1 + Math.atan2(y, x) / tau) * count;

    const i = Math.floor(n);

    const a = ratios[i % count];

    const scale = a + (ratios[(i + 1) % count] - a) * (n - i);

    if (!face || !delta) {
      return scale;
    }

    // 接近交接点时沿半径轻推脸部，影响范围在头颈交界处平滑衰减。
    const d = (x - face[0]) ** 2 + (y - face[1]) ** 2;

    const weight = Math.max(0, 1 - d / (face[2] * .62) ** 2);

    const radius = current[i % count] + (current[(i + 1) % count] - current[i % count]) * (n - i);

    const edge = Math.max(0, Math.min(1, (1 - Math.hypot(x, y) / radius) / Math.max(.18, 1 - face[3])));

    return scale * (1 + edge * delta * weight * weight * (3 - 2 * weight) / Math.max(.48, face[3]));
  };
}
