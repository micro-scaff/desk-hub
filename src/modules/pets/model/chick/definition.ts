/** 小鸡的图鉴、成长阶段和养成参数。 */
import colors from "../../species/colors";
import type TPetDefinition from "../../species/TPetDefinition";

/**
 * 小鸡的默认档案、形象与动作参数。
 */
const chick: TPetDefinition<"chick"> = {
  skeleton: "chick",
  atlasStages: [
    "young",
    "junior",
    "adult"
  ],
  anatomy: "chick",
  name: "米粒",
  initial: {
    fullness: 73,
    mood: 81,
    energy: 74
  },
  speed: 0.95,
  theme: "lilac",
  portrait: {
    x: 128,
    y: 118,
    width: 194
  },
  regions: {
    base: "feathers",
    paws: "feet",
    nose: "beak",
    tip: "wingColor",
    fluffy: "crest"
  },
  motion: {
    run: "chick",
    feed: "chick",
    play: "chick",
    stride: 0.56,
    period: 0.42,
    tempo: 1
  },
  defaultPalette: 0,
  palette: [
    colors("#ffd478", "#cc752d", "#694334", "#ffa646", "spots", "#fff1c4", "#ffedb2", "#ed8c3a", "#ffb656"),
    colors("#fff4ce", "#f7ca90", "#504043", "#efa04a", "plain", "#fffef3", "#fff8ed", "#f49556", "#ffe6a0"),
    colors("#be7447", "#693025", "#774329", "#fba742", "stripes", "#fff1b9", "#ffe6be", "#f88e33", "#8d4c37"),
    colors("#70707f", "#403346", "#723a32", "#fbaa4e", "patch", "#f4e5d7", "#d8c8bf", "#f3963a", "#57566b")
  ]
};

export default chick;
