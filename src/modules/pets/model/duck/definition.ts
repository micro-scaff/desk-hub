/** 鸭子的图鉴、成长阶段和养成参数。 */
import colors from "../../species/colors";
import type TPetDefinition from "../../species/TPetDefinition";

/**
 * 小鸭的默认档案、形象与动作参数。
 */
const duck: TPetDefinition<"duck"> = {
  skeleton: "duck",
  atlasStages: [
    "young",
    "junior",
    "adult"
  ],
  anatomy: "duck",
  name: "蛋黄",
  initial: {
    fullness: 74,
    mood: 84,
    energy: 73
  },
  speed: 0.85,
  theme: "mint",
  portrait: {
    x: 132,
    y: 108,
    width: 188
  },
  regions: {
    base: "feathers",
    paws: "feet",
    nose: "beak",
    tip: "wingColor",
    fluffy: "crest"
  },
  motion: {
    run: "duck",
    feed: "duck",
    play: "duck",
    stride: 0.53,
    period: 0.62,
    tempo: 1
  },
  defaultPalette: 0,
  palette: [
    colors("#ffdc61", "#ef9e32", "#553647", "#ff9946", "plain", "#fff6cd", "#fff3be", "#ff9d45", "#ffbd46"),
    colors("#fff6da", "#e4c091", "#603432", "#ffa054", "spots", "#fffdf3", "#fff6de", "#ee8e44", "#ffebbc"),
    colors("#72aa91", "#255863", "#504232", "#ffc444", "patch", "#ffeed3", "#e1ba89", "#e98345", "#517e9c"),
    colors("#e5a76a", "#a05435", "#583532", "#e78633", "stripes", "#fff8db", "#ffe4b8", "#fa883b", "#bf743c")
  ]
};

export default duck;
