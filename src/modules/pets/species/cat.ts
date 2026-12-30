import colors from "./colors";
import type TPetDefinition from "./TPetDefinition";

/**
 * 猫咪的默认档案、形象与动作参数。
 */
const cat: TPetDefinition<"companion"> = {
  skeleton: "companion",
  anatomy: "cat",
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
    stride: 0.77,
    period: 0.8,
    tempo: 1
  },
  defaultPalette: 3,
  palette: [
    colors("#ffebc8", "#da864e", "#6a462f", "#b56860", "stripes"),
    colors("#f6cb95", "#a8572f", "#79402e", "#482d30", "stripes"),
    colors("#c4cbda", "#79859c", "#34565a", "#905d6f", "stripes", "#fff8ed", "#fff1de", "#fffaf2", "#fff5de", false),
    colors("#ffbc70", "#bc5318", "#117762", "#ef8b84", "stripes")
  ]
};

export default cat;
