/** 蜜袋鼯的图鉴、成长阶段和养成参数。 */
import colors from "../../species/colors";
import type TPetDefinition from "../../species/TPetDefinition";

/**
 * 蜜袋鼯的默认档案、形象与动作参数。
 */
const sugarGlider: TPetDefinition<"sugar-glider"> = {
  skeleton: "sugar-glider",
  atlasStages: [
    "young",
    "junior",
    "adult"
  ],
  anatomy: "sugar-glider",
  name: "星星",
  initial: {
    fullness: 70,
    mood: 88,
    energy: 77
  },
  speed: 1.16,
  theme: "lemon",
  portrait: {
    x: 136,
    y: 110,
    width: 202
  },
  regions: {},
  motion: {
    run: "sugar-glider",
    feed: "sugar-glider",
    play: "sugar-glider",
    stride: 1.53,
    period: 1.16,
    tempo: 1
  },
  defaultPalette: 0,
  palette: [
    colors("#b1b5ce", "#45405b", "#6c4560", "#f4858a", "patch", "#fff7ee", "#f5e5e0", "#ffb8a6", "#393249"),
    colors("#d4ac80", "#855839", "#5b3a3a", "#c56866", "stripes", "#fff4d6", "#ffe1be", "#ffc39b", "#673b31"),
    colors("#f9f6ef", "#c5b2ad", "#713a46", "#f4989b", "plain", "#ffffff", "#fff2dc", "#f5c4b6", "#c2a699"),
    colors("#7e839a", "#292637", "#495673", "#e07a96", "spots", "#e2eafa", "#d6d8f0", "#f2b7ad", "#383142")
  ]
};

export default sugarGlider;
