/** 仓鼠的图鉴、成长阶段和养成参数。 */
import colors from "../../species/colors";
import type TPetDefinition from "../../species/TPetDefinition";

/**
 * 仓鼠的默认档案、形象与动作参数。
 */
const hamster: TPetDefinition<"hamster"> = {
  skeleton: "hamster",
  atlasStages: [
    "young",
    "junior",
    "adult"
  ],
  anatomy: "hamster",
  name: "豆豆",
  initial: {
    fullness: 65,
    mood: 84,
    energy: 80
  },
  speed: 1.08,
  theme: "apricot",
  portrait: {
    x: 128,
    y: 130,
    width: 196
  },
  head: {
    x: 128,
    y: 132,
    eye: 0.88,
    gap: 35,
    ear: 51,
    top: -37
  },
  regions: {
    tip: false
  },
  motion: {
    run: "hamster",
    feed: "hamster",
    play: "hamster",
    stride: 0.34,
    period: 0.31,
    tempo: 1.23
  },
  defaultPalette: 0,
  palette: [
    colors("#ffbc65", "#b4612e", "#613533", "#ee9089", "stripes"),
    colors("#e6eaf1", "#999bad", "#4a4d6c", "#dd9088", "patch"),
    colors("#ffda87", "#f2a142", "#754536", "#de8d80", "plain"),
    colors("#a7958b", "#513d40", "#3d3742", "#c07a79", "stripes")
  ]
};

export default hamster;
