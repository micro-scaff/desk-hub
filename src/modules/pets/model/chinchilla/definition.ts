/** 龙猫的图鉴、成长阶段和养成参数。 */
import colors from "../../species/colors";
import type TPetDefinition from "../../species/TPetDefinition";

/**
 * 龙猫的默认档案、形象与动作参数。
 */
const chinchilla: TPetDefinition<"chinchilla"> = {
  skeleton: "chinchilla",
  atlasStages: [
    "young",
    "junior",
    "adult"
  ],
  anatomy: "chinchilla",
  name: "云朵",
  initial: {
    fullness: 74,
    mood: 86,
    energy: 78
  },
  speed: 1.04,
  theme: "lilac",
  portrait: {
    x: 143,
    y: 118,
    width: 198
  },
  head: {
    x: 138,
    y: 118,
    eye: 1.02,
    gap: 31,
    ear: 44,
    top: -30
  },
  regions: {},
  motion: {
    run: "chinchilla",
    feed: "chinchilla",
    play: "chinchilla",
    stride: 0.69,
    period: 0.51,
    tempo: 0.94
  },
  defaultPalette: 0,
  palette: [
    colors("#a6adca", "#565477", "#403960", "#986477", "patch", "#fff9fa", "#f4ecfa", "#fff4ef", "#5c5671"),
    colors("#f8f8fd", "#bab5ca", "#694b73", "#d38898", "plain", "#ffffff", "#fff6ee", "#fff4ef", "#ded4ef"),
    colors("#e7c19e", "#905f4c", "#744034", "#a96567", "spots", "#ffeedb", "#fff1d8", "#ffefd4", "#a87d66"),
    colors("#767386", "#3b3046", "#39324a", "#9c6476", "stripes", "#ede4ed", "#e5dce0", "#ddcfd4", "#493d52")
  ]
};

export default chinchilla;
