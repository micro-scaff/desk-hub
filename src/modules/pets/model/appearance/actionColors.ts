/** 将局部染色烘入补绘网格的顶点乘色，主渲染和兼容路径共享同一份结果。 */
import type ICoat from "../../renderer/avatar/types/ICoat";
import type IMaterial from "./IMaterial";

interface IView {
  material?: IMaterial;
  tone?: number[];
}

/**
 * 将自选颜色换算成保留纹理明暗关系的 RGB 乘色。
 * @param value 十六进制自定义色。
 * @param tone 区域基准色。
 * @returns 三个通道的相对强度。
 */
function tint(value: string, tone: number[]): number[] {
  return tone.map((source, i) => {
    return Number.parseInt(value.slice(2 * i + 1, 2 * i + 3), 16) / Math.max(32, source);
  });
}

/**
 * 把带柔边的标注椭圆叠入当前颜色。
 * @param rgb 网格乘色缓冲。
 * @param slot 当前顶点的起始下标。
 * @param color 区域颜色。
 * @param weight 染色覆盖率。
 * @returns {void} 无返回值。
 */
function mix(rgb: Float32Array, slot: number, color: number[], weight: number): void {
  const amount = Math.max(0, Math.min(1, weight));

  for (let i = 0; i < 3; i++) {
    rgb[slot + i] += (color[i] - rgb[slot + i]) * amount;
  }
}

/**
 * 在补绘图层的原始纹理坐标中计算局部颜色。骨链运动和换向都不会令图案滑移。
 * @param coat 用户当前外观。
 * @param defaults 当前物种默认外观。
 * @param surface 当前姿势或翻滚视角的分区与平均色。
 * @param columns 网格列数。
 * @param rows 网格行数。
 * @param baseTint 图层原有的底色乘数。
 * @returns 逐顶点 RGB 数组。无需局部处理时沿用图层默认乘色。
 */
export default function actionColors(coat: ICoat, defaults: ICoat, surface: IView, columns: number, rows: number, baseTint: Float32Array): Float32Array | undefined {
  const {
    material, tone
  } = surface;

  if (!material || !tone) {
    return undefined;
  }

  const pattern = coat.pattern !== "plain" && coat.intensity > 0 && (
    coat.pattern !== defaults.pattern || coat.intensity !== defaults.intensity || coat.ink !== defaults.ink || coat.seed !== defaults.seed
  );

  const base = coat.base === defaults.base ? [
    ...baseTint
  ] : tint(coat.base, tone);

  const zones: [number[], number[], boolean][] = [];

  for (const key of [
    "nose",
    "tip",
    "chest",
    "belly",
    "paws",
    "eyes"
  ] as const) {
    const eye = key === "eyes";

    const active = coat[key] !== defaults[key];

    if (!active && (!eye || (!pattern && coat.base === defaults.base))) {
      continue;
    }

    const source = eye ? [
      82,
      73,
      64
    ] : tone;

    const target = active ? tint(coat[key] || coat.base, source) : [
      1,
      1,
      1
    ];

    const guides = eye || key === "paws" ? material[key] : [
      material[key]
    ];

    const markings = guides ?? [];

    for (const region of markings) {
      if (region) {
        zones.push([
          region,
          target,
          eye
        ]);
      }
    }
  }

  if (!pattern && zones.length === 0 && coat.base === defaults.base) {
    return undefined;
  }

  const colors = new Float32Array((rows + 1) * (columns + 1) * 3);

  const ink = tint(coat.ink, tone);

  const [
    cx,
    cy,
    rx,
    ry,
    angle
  ] = material.body;

  const c = Math.cos(angle * Math.PI / 180);

  const s = Math.sin(angle * Math.PI / 180);

  const seed = ((coat.seed * 9301 + 49_297) % 233_280) / 116_640 - 1;

  for (let j = 0; j < colors.length / 3; j++) {
    const u = j % (columns + 1) / columns;

    const v = Math.floor(j / (columns + 1)) / rows;

    colors.set(base, j * 3);

    if (pattern) {
      const x = ((u - cx) * c + (v - cy) * s) / rx;

      const y = ((v - cy) * c - (u - cx) * s) / ry;

      const border = Math.max(0, Math.min(1, (1 - x * x - y * y) * 2.3));

      const a = x + seed * .18;

      let draw = 1 - Math.hypot(a + .21, y + .16) * 1.41;

      if (coat.pattern === "stripes") {
        draw = (Math.cos((a + .17 * y * y) * 14) - .32) * 2;
      } else if (coat.pattern === "spots") {
        draw = (Math.sin(a * 10) * Math.cos(y * 8) - .35) * 2;
      }

      mix(colors, j * 3, ink, border * Math.min(1, draw) * coat.intensity / 100);
    }

    for (const [
      region,
      color,
      eye
    ] of zones) {

      // 大眼保留彩色虹膜外侧的深色眼线。小眼至少覆盖一个网格顶点。
      const scale = eye ? .88 : 1;

      const dx = (u - region[0]) / Math.max(region[2] * scale, .85 / columns);

      const dy = (v - region[1]) / Math.max(region[3] * scale, .85 / rows);

      const d = dx * dx + dy * dy;

      if (d < 1) {
        const strength = eye && coat.eyes !== defaults.eyes ? Math.min(1, .32 + 2.4 * d) : .94;

        mix(colors, j * 3, color, strength * Math.min(1, (1 - d) * 2));
      }
    }
  }

  return colors;
}
