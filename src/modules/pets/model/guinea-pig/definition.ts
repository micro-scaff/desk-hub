/** 豚鼠的图鉴、成长阶段和养成参数。 */
import colors from "../../species/colors";
import type TPetDefinition from "../../species/TPetDefinition";

/**
 * 豚鼠的默认档案、形象与动作参数。
 */
const guineaPig: TPetDefinition<"guinea-pig"> = {
  skeleton: "guinea-pig",
  atlasStages: [
    "young",
    "junior",
    "adult"
  ],
  anatomy: "guinea-pig",
  name: "芋圆",
  initial: {
    fullness: 70,
    mood: 80,
    energy: 76
  },
  speed: 0.8,
  theme: "rose",
  portrait: {
    x: 128,
    y: 137,
    width: 184
  },
  head: {
    x: 128,
    y: 131,
    eye: 0.89,
    gap: 37,
    ear: 58,
    top: -33
  },
  regions: {
    tip: false
  },
  motion: {
    run: "guinea-pig",
    feed: "guinea-pig",
    play: "guinea-pig",
    stride: 0.42,
    period: 0.46,
    tempo: 0.81
  },
  defaultPalette: 0,
  palette: [
    colors("#e6a267", "#6f3932", "#583636", "#b76c67", "patch"),
    colors("#faf1e1", "#3e3341", "#44405a", "#b47976", "spots"),
    colors("#ffd59e", "#c38554", "#763b2e", "#db876e", "plain"),
    colors("#aa6644", "#f6dbbe", "#533235", "#b16d69", "patch")
  ]
};

export default guineaPig;
