import schema from "@/modules/pets/species/config";
import type IAvatarProps from "@/modules/pets/contracts/IAvatarProps";
import type ICoat from "@/shared/avatar/types/ICoat";

interface IPalette {
  colors: Float32Array;
  parameters: Record<string, number>;
}

function channel(hex: string, index: number): number {
  return Number.parseInt(hex.slice(1 + index * 2, 3 + index * 2), 16);
}

/**
 * 按图层名称绑定染色区域，以出厂贴图为基准保留毛色明暗，未启用的局部颜色跟随底毛。
 * @param kind 模型身份。
 * @param coat 已校验的外观。
 * @param ids 按绘制顺序排列的网格。
 * @returns 四通道乘色与模型的斑纹、蓬松参数。
 */
export default function palette(
    kind: IAvatarProps["kind"],
    coat: ICoat,
    ids: string[]
): IPalette {
  const defaults = schema.defaults(kind);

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

    for (let j = 0; j < 3; j++) {
      colors[i * 4 + j] = channel(color || coat.base, j) / channel(original, j);
    }
  }

  const intensity = coat.intensity / 100;

  return {
    colors,
    parameters: {
      ParamSeed: ((coat.seed * 9301 + 49_297) % 233_280) / 116_640 - 1,
      ParamFluff: Number(coat.fluffy),
      ParamStripes: coat.pattern === "stripes" ? intensity : 0,
      ParamSpots: coat.pattern === "spots" ? intensity : 0,
      ParamPatch: coat.pattern === "patch" ? intensity : 0
    }
  };
}
