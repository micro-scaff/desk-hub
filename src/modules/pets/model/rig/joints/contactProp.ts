/** 道具沿用物种的动作轨迹，接触区域以分龄原画的真实口鼻为准。 */
import type IPart from "../types/IPart";
import type ISurface from "../types/ISurface";

/**
 * 对齐咬合点与取食物品，跟随原控制器的吞咽和收回动作。
 * @param surface 道具图层及局部范围。
 * @param part 物种提供的道具关节。
 * @param mouth 实际口鼻点。
 * @param motion 本帧参数。
 * @param offset 该物种设定的道具偏移、缩放和绝对位置标记。
 * @returns 贴合原画的局部道具。
 */
export default function contactProp(surface: ISurface, part: IPart, mouth: number[], motion: Record<string, number>, offset?: number[]): IPart {
  const {
    id, box
  } = surface;

  const [
    left,
    top,
    w,
    h
  ] = box;

  // 环尾落在前景时，投影中心仍以承重脚掌为准。
  if (id === "Shadow") {
    return {
      ...part,
      alpha: (part.alpha ?? 1) * .65,
      point: (u, v) => {
        return [
          128 + (offset?.[0] ?? 0) + (u - left - w / 2) * 202 / w,
          233 + (offset?.[1] ?? 0) + (v - top - h / 2) * 29 / h
        ];
      }
    };
  }

  if (offset) {
    const [
      dx,
      dy,
      scale = 1,
      absolute = 0,
      mix = 1
    ] = offset;

    const [
      x,
      y
    ] = part.point(left + w / 2, top + h / 2);

    return {
      ...part,
      point(u, v) {
        const [
          a,
          b
        ] = part.point(u, v);

        return [
          (absolute === 2 ? x + (mouth[0] + dx - x) * mix : (absolute ? dx : dx + x)) + (a - x) * scale,
          (absolute === 2 ? y + (mouth[1] + dy - y) * mix : (absolute ? dy : dy + y)) + (b - y) * scale
        ];
      }
    };
  }

  if (id === "Nose_Tongue") {
    const length = motion.ParamTongue;

    return {
      ...part,
      point: (u, v) => {
        return [
          mouth[0] + v * length * .51,
          mouth[1] + u * .64 + v * length * .22
        ];
      }
    };
  }

  if (![
    "Treat",
    "Kibble",
    "Bite",
    "Grain",
    "Seeds",
    "Lettuce",
    "Bowl"
  ].includes(id)) {
    return part;
  }

  const [
    x,
    y
  ] = part.point(0, 0);

  const base = id === "Seeds" || id === "Bowl" || (id === "Treat" && w > 100);

  const size = Math.min(.81, (base ? 70 : 48) / w);

  const center = left + w * .5;

  const cx = Math.max(w * size / 2 + 5, Math.min(251 - w * size / 2, mouth[0]));

  const bite = Math.min(1, (motion.ParamMouthOpenY + motion.ParamTongue) * 1.5);

  const py = Math.min(238 - size * (h + top), mouth[1] + 3 + 4 * (1 - bite));

  return {
    ...part,
    point(u, v) {
      if (base) {
        return [
          cx + (u - center) * size,
          238 + (v - top - h) * size
        ];
      }

      const [
        a,
        b
      ] = part.point(u, v);

      return [
        cx + (a - x) * size,
        py + (b - y) * size
      ];
    }
  };
}
