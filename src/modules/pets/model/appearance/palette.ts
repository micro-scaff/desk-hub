/** 将用户外观映射到分件表面，原画默认配色无需叠加染色纹理。 */
import schema from "@/modules/pets/species/config";
import type IAvatarProps from "@/modules/pets/contracts/IAvatarProps";
import type ICoat from "@/shared/avatar/types/ICoat";

import catalog from "../../species/catalog";

interface IPalette {
  colors: Float32Array;
  parameters: Record<string, number>;
}

/**
 * 解析一个颜色分量。
 * @param hex 十六进制颜色。
 * @param index RGB 下标。
 * @returns 0 到 255 的颜色分量。
 */
function channel(hex: string, index: number): number {
  return Number.parseInt(hex.slice(1 + index * 2, 3 + index * 2), 16);
}

/**
 * 按图层名称绑定染色区域，以出厂贴图为基准保留毛色明暗，未启用的局部颜色跟随底毛。
 * @param kind 模型身份。
 * @param coat 已校验的外观。
 * @param ids 按绘制顺序排列的网格。
 * @param surfaces 每层原画的非透明像素平均色。
 * @returns 四通道乘色与模型的斑纹、蓬松参数。
 */
export default function palette(
    kind: IAvatarProps["kind"],
    coat: ICoat,
    ids: string[],
    surfaces?: {tone?: number[]}[]
): IPalette {
  const defaults = schema.defaults(kind);

  const dyes: Record<string, number> = {};

  const colors = new Float32Array(ids.length * 4).fill(1);

  for (const [
    i,
    id
  ] of ids.entries()) {
    const region = id.split("_", 1)[0].toLowerCase() as keyof ICoat;

    const original = defaults[region];

    const color = coat[region];

    if (!id.includes("_") || typeof original !== "string" || typeof color !== "string") {
      continue;
    }

    const target = color || coat.base;

    dyes[`dye_${region}`] = Number(target !== original || defaults.base !== coat.base);

    if (target === original) {
      continue;
    }

    // 仅在换色时以分件实色归一化。原色直接绘制，保留原画中的多色羽毛和毛尖。
    const source = surfaces?.[i].tone;

    for (let j = 0; j < 3; j++) {
      const base = source?.[j] ?? channel(original, j);

      colors[i * 4 + j] = channel(target, j) / Math.max(32, base);
    }
  }

  const intensity = coat.intensity / 100;

  return {
    colors,
    parameters: {
      ...dyes,
      ParamPatternLayer: Number(coat.pattern !== defaults.pattern || coat.ink !== defaults.ink || coat.seed !== defaults.seed || coat.intensity !== defaults.intensity),
      ParamVolume: catalog[kind].regions.fluffy === false ? 0 : Number(coat.fluffy) - Number(defaults.fluffy),
      ParamSeed: ((coat.seed * 9301 + 49_297) % 233_280) / 116_640 - 1,
      ParamFluff: Number(coat.fluffy),
      ParamStripes: coat.pattern === "stripes" ? intensity : 0,
      ParamSpots: coat.pattern === "spots" ? intensity : 0,
      ParamPatch: coat.pattern === "patch" ? intensity : 0
    }
  };
}
