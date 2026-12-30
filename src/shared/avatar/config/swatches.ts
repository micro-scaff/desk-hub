import type ICoat from "../types/ICoat";

function colors(
    base: string, ink: string, eyes: string, nose: string, pattern: string,
    chest = "#fff8ed", belly = "#fff1de", paws = "#fffaf2", tip = "#fff5de"
): ICoat {
  return {
    generator: 1,
    seed: 37,
    base,
    ink,
    eyes,
    nose,
    chest,
    belly,
    paws,
    tip,
    pattern,
    fluffy: true,
    intensity: 68
  };
}

/**
 * 各物种的四款配色，顺序对应编辑器。鸟喙和龟甲沿用档案中的鼻色和尾色。
 */
const swatches = {
  rabbit: [
    colors("#fff2e6", "#dfa990", "#814256", "#e48b86", "plain"),
    colors("#d6a075", "#8c573e", "#604044", "#ab6a66", "patch"),
    colors("#afb9ca", "#747690", "#425579", "#b16b77", "spots"),
    colors("#fff9ec", "#483740", "#442838", "#e99094", "patch")
  ],
  hamster: [
    colors("#ffbc65", "#b4612e", "#613533", "#ee9089", "stripes"),
    colors("#e6eaf1", "#999bad", "#4a4d6c", "#dd9088", "patch"),
    colors("#ffda87", "#f2a142", "#754536", "#de8d80", "plain"),
    colors("#a7958b", "#513d40", "#3d3742", "#c07a79", "stripes")
  ],
  "guinea-pig": [
    colors("#e6a267", "#6f3932", "#583636", "#b76c67", "patch"),
    colors("#faf1e1", "#3e3341", "#44405a", "#b47976", "spots"),
    colors("#ffd59e", "#c38554", "#763b2e", "#db876e", "plain"),
    colors("#aa6644", "#f6dbbe", "#533235", "#b16d69", "patch")
  ],
  chinchilla: [
    colors("#a6adca", "#565477", "#403960", "#986477", "patch", "#fff9fa", "#f4ecfa", "#fff4ef", "#5c5671"),
    colors("#f8f8fd", "#bab5ca", "#694b73", "#d38898", "plain", "#ffffff", "#fff6ee", "#fff4ef", "#ded4ef"),
    colors("#e7c19e", "#905f4c", "#744034", "#a96567", "spots", "#ffeedb", "#fff1d8", "#ffefd4", "#a87d66"),
    colors("#767386", "#3b3046", "#39324a", "#9c6476", "stripes", "#ede4ed", "#e5dce0", "#ddcfd4", "#493d52")
  ],
  parrot: [
    colors("#7fcf74", "#187778", "#674232", "#ff9442", "stripes", "#ffe166", "#d1ed7c", "#ee9965", "#2878af"),
    colors("#69bbdf", "#3661a0", "#484462", "#e2a25e", "patch", "#fffdf2", "#bfedff", "#d99483", "#304899"),
    colors("#adb3c4", "#4e566e", "#634336", "#d09c78", "spots", "#ffe379", "#eee5d4", "#d5907c", "#636682"),
    colors("#ff7858", "#913959", "#543234", "#ffd292", "patch", "#ffbb47", "#ffd966", "#be806f", "#277dae")
  ],
  turtle: [
    colors("#95cf77", "#366e4c", "#573733", "#7b8545", "patch", "#ffdc8b", "#ffecb1", "#87bd68", "#69ab59"),
    colors("#c6d678", "#6e6a38", "#503b28", "#817236", "stripes", "#ffe89e", "#fff2c2", "#b0c16f", "#969946"),
    colors("#9bd6a3", "#784334", "#5b4338", "#965b42", "spots", "#ffe4a6", "#fff2c1", "#7fb88a", "#be8053"),
    colors("#92dcca", "#236574", "#3a374a", "#5b8c80", "patch", "#fff4bd", "#ffedaf", "#6fc6a9", "#3b9e93")
  ]
};

export default swatches;
