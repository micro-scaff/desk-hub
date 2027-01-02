/** 小蛇的图鉴、成长阶段和养成参数。 */
import colors from "../../species/colors";
import type TPetDefinition from "../../species/TPetDefinition";

/**
 * 小蛇的默认档案、形象与动作参数。
 */
const snake: TPetDefinition<"snake"> = {
  skeleton: "snake",
  atlasStages: [
    "young",
    "junior",
    "adult"
  ],
  anatomy: "snake",
  name: "青团",
  initial: {
    fullness: 78,
    mood: 80,
    energy: 73
  },
  speed: 0.78,
  theme: "mint",
  portrait: {
    x: 132,
    y: 98,
    width: 178
  },
  regions: {
    base: "scales",
    nose: "tongue",
    chest: "neck",
    paws: "sideMarks",
    fluffy: "sheen"
  },
  motion: {
    run: "snake",
    feed: "snake",
    play: "snake",
    stride: 1,
    period: 1.05,
    tempo: 1,
    transitionRate: 2.6
  },
  defaultPalette: 0,
  palette: [
    colors("#8bd994", "#409473", "#9a6029", "#ec6178", "spots", "#fff6cd", "#fff1b4", "#fef1a1", "#fbc352"),
    colors("#ffae76", "#c54d36", "#98362b", "#db3c67", "stripes", "#ffebca", "#fff3d9", "#ffe2af", "#ff805b"),
    colors("#87cddd", "#3973ae", "#165576", "#da5285", "patch", "#d5f9f5", "#def5ed", "#fff9d9", "#6896d2"),
    colors("#e6c4f6", "#9863b0", "#565193", "#d55988", "spots", "#fff2fc", "#fff6eb", "#fffadf", "#cc88d9")
  ]
};

export default snake;
