/** 小龟的图鉴、成长阶段和养成参数。 */
import colors from "../../species/colors";
import type TPetDefinition from "../../species/TPetDefinition";

/**
 * 小龟的默认档案、形象与动作参数。
 */
const turtle: TPetDefinition<"turtle"> = {
  skeleton: "turtle",
  atlasStages: [
    "young",
    "junior",
    "adult"
  ],
  anatomy: "turtle",
  name: "慢慢",
  initial: {
    fullness: 76,
    mood: 76,
    energy: 68
  },
  speed: 0.38,
  theme: "mint",
  portrait: {
    x: 162,
    y: 138,
    width: 172
  },
  regions: {
    base: "skin",
    nose: false,
    fluffy: false,
    ink: "shellMarks",
    chest: "neck",
    belly: "plastron",
    paws: "feet",
    tip: "shell"
  },
  motion: {
    run: "turtle",
    feed: "turtle",
    play: "turtle",
    stride: 0.4,
    period: 1.23,
    tempo: 1
  },
  defaultPalette: 0,
  palette: [
    colors("#95cf77", "#366e4c", "#573733", "#7b8545", "patch", "#ffdc8b", "#ffecb1", "#87bd68", "#69ab59"),
    colors("#c6d678", "#6e6a38", "#503b28", "#817236", "stripes", "#ffe89e", "#fff2c2", "#b0c16f", "#969946"),
    colors("#9bd6a3", "#784334", "#5b4338", "#965b42", "spots", "#ffe4a6", "#fff2c1", "#7fb88a", "#be8053"),
    colors("#92dcca", "#236574", "#3a374a", "#5b8c80", "patch", "#fff4bd", "#ffedaf", "#6fc6a9", "#3b9e93")
  ]
};

export default turtle;
