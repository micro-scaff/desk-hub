/** 按部件绑定手绘纹理的染色通道，保留原画毛尖的亮度变化。 */
import type ICoat from "../../../renderer/avatar/types/ICoat";
import preset from "../../../species/preset";
import orbits from "../face/orbits.json" with { type: "json" };

const defaults = preset("cat");

interface IPalette {
  colors: Float32Array;
  parameters: Record<string, number>;
}

/**
 * 决定部件所用的着色区域。白袜与瞳孔高光单独处理。
 * @param id 图集层名。
 * @returns 对应的外观字段。
 */
function zone(id: string): "ink" | "eyes" | "paws" | "tip" | "chest" | "nose" | "belly" | "base" | undefined {
  if ((/Ink$|Ring$|^spots$|^patch$/u).test(id)) {
    return "ink";
  }

  if ((/^eye[01]$/u).test(id)) {
    return "eyes";
  }

  if ((/Paw$|Sock$/u).test(id)) {
    return "paws";
  }

  if (id.endsWith("Tip")) {
    return "tip";
  }

  if (id === "ruff" || id === "chin") {
    return "chest";
  }

  if (id === "nose" || id === "belly") {
    return id;
  }

  if (id.endsWith("Dye")) {
    return "base";
  }

  return undefined;
}

/**
 * 保留原画默认颜色，通过相对亮度和色相调节毛色与虹膜。
 * @param coat 编辑器选中的颜色和花纹。
 * @param ids 当前图集的绘制顺序。
 * @param stage 用于校正每幅原画的虹膜底色。
 * @returns 网格乘色和造型参数。
 */
export default function palette(coat: ICoat, ids: string[], stage: 0 | 1 | 2 = 1): IPalette {
  const colors = new Float32Array(ids.length * 4).fill(1);

  // 银灰毛色的眼眶和眼线去掉原画红棕偏色，高光保持原色。
  const blue = Number.parseInt(coat.base.slice(5), 16);

  const red = Number.parseInt(coat.base.slice(1, 3), 16);

  const silver = Math.max(0, Math.min(1, (blue - red + 5) / 27));

  const patterns: Record<string, number> = {
    stripes: 0,
    spots: 1,
    patch: 2
  };

  for (const [
    i,
    id
  ] of ids.entries()) {
    const key = zone(id);

    const shade = (/^(?:HL|FL)/u).test(id) ? .87 : 1;

    if (silver && (/^(?:lid|rim)[01]$/u).test(id)) {
      colors[i * 4] = 1 - .33 * silver;
      colors[i * 4 + 1] = 1 - .07 * silver;
      colors[i * 4 + 2] = 1 + .44 * silver;

      continue;
    }

    if (!key || (coat[key] || coat.base) === defaults[key]) {
      colors.fill(shade, i * 4, i * 4 + 3);

      continue;
    }

    for (let c = 0; c < 3; c++) {
      const start = c * 2 + 1;

      const channel = Number.parseInt((coat[key] || coat.base).slice(start, start + 2), 16);

      // 对双眼独立统计原稿的有效虹膜均色，排除瞳孔和反光。
      const reference = key === "eyes" ? orbits[stage][Number(id.at(-1))].iris[c] : Number.parseInt(defaults[key].slice(start, start + 2), 16);

      const original = key === "base" ? 194 : reference;

      const ink = (/Ink$|Ring$/u).test(id);

      const ratio = (channel + 12) / ((ink ? 138 : original) + 12);

      colors[i * 4 + c] = shade * Math.min(3.5, ratio);
    }
  }

  return {
    colors,
    parameters: {
      pattern: patterns[coat.pattern] ?? 3,
      strength: coat.intensity / 100,
      colored: Number(coat.ink !== defaults.ink),
      dye: Number(coat.base !== defaults.base),
      fluff: coat.fluffy ? 1 : 0,
      seed: (coat.seed % 13) / 13
    }
  };
}
