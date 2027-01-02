/** 奶糖的独立骨架、图集目录、初始档案和可选外观。 */
import colors from "../../species/colors";
import type TPetDefinition from "../../species/TPetDefinition";

/**
 * 猫咪的默认档案、形象与动作参数。
 */
const cat: TPetDefinition<"cat"> = {
  skeleton: "cat",
  anatomy: "cat",
  atlasStages: [
    "kitten",
    "junior",
    "adult"
  ],
  name: "奶糖",
  initial: {
    fullness: 68,
    mood: 82,
    energy: 74
  },
  speed: 1,
  theme: "apricot",
  portrait: {
    x: 133,
    y: 98,
    width: 196
  },
  regions: {},
  motion: {
    run: "cat",
    feed: "cat",
    play: "cat",
    stride: 0.67,
    period: 0.8,
    tempo: 1,
    preparation: 165,
    minimumPeriod: {
      target: 485,
      quiet: 660,
      active: 550
    }
  },
  defaultPalette: 3,
  paletteLabels: [
    "cream",
    "tea",
    "mist",
    "ginger"
  ],
  palette: [
    colors("#ffebc8", "#da864e", "#6a462f", "#b56860", "stripes"),
    colors("#f6cb95", "#a8572f", "#79402e", "#482d30", "stripes"),
    colors("#c4cbda", "#79859c", "#6387ae", "#c58281", "stripes", "#fff8ed", "#fff1de", "#fffaf2", "#fff5de", false),
    colors("#ffbc70", "#bc5318", "#a18646", "#ef8b84", "stripes")
  ]
};

export default cat;
