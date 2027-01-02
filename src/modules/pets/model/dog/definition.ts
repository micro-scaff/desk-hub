/** 狗狗的静态档案、漫游步频及外观预设。 */
import colors from "../../species/colors";
import type TPetDefinition from "../../species/TPetDefinition";

/**
 * 狗狗的默认档案、形象与动作参数。
 */
const dog: TPetDefinition<"dog"> = {
  skeleton: "dog",
  atlasStages: [
    "young",
    "junior",
    "adult"
  ],
  anatomy: "dog",
  name: "布丁",
  initial: {
    fullness: 74,
    mood: 76,
    energy: 66
  },
  speed: 1,
  theme: "mint",
  portrait: {
    x: 133,
    y: 111,
    width: 210
  },
  regions: {},
  motion: {
    run: "dog",
    feed: "dog",
    play: "dog",
    stride: 0.65,
    period: 0.6,
    tempo: 1,
    preparation: 165,
    minimumPeriod: {
      target: 485,
      quiet: 660,
      active: 550
    }
  },
  defaultPalette: 1,
  paletteLabels: [
    "cream",
    "tea",
    "mist",
    "ginger"
  ],
  palette: [
    colors("#ffebc8", "#da864e", "#6a462f", "#b56860", "patch"),
    colors("#f6cb95", "#a8572f", "#79402e", "#482d30", "patch"),
    colors("#c4cbda", "#79859c", "#34565a", "#905d6f", "patch", "#fff8ed", "#fff1de", "#fffaf2", "#fff5de", false),
    colors("#ffbc70", "#bc5318", "#117762", "#ef8b84", "patch")
  ]
};

export default dog;
