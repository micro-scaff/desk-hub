import colors from "./colors";
import type TPetDefinition from "./TPetDefinition";

/**
 * 企鹅的默认档案、形象与动作参数。
 */
const penguin: TPetDefinition<"waddle"> = {
  skeleton: "waddle",
  anatomy: "penguin",
  name: "冰糖",
  initial: {
    fullness: 73,
    mood: 83,
    energy: 74
  },
  speed: 0.91,
  theme: "lemon",
  portrait: {
    x: 128,
    y: 102,
    width: 182
  },
  regions: {
    base: "feathers",
    paws: "feet",
    nose: "beak",
    tip: "fin",
    fluffy: "crest"
  },
  motion: {
    run: "penguin",
    feed: "penguin",
    play: "penguin",
    stride: 0.425,
    period: 0.71,
    tempo: 1
  },
  defaultPalette: 0,
  palette: [
    colors("#394a67", "#758eb4", "#527990", "#ffab42", "plain", "#fffdf4", "#f3f6ff", "#eba046", "#273655"),
    colors("#5378a9", "#2d4a79", "#47789d", "#ffa74c", "patch", "#effaff", "#ddedfc", "#f79440", "#315b88"),
    colors("#9da7b9", "#566377", "#623430", "#fda950", "spots", "#fffbfa", "#f7eae2", "#f88a43", "#747c98"),
    colors("#6c6588", "#443756", "#4d5069", "#ffbe5d", "stripes", "#fff5f3", "#f5f0fc", "#f4934a", "#51446e")
  ]
};

export default penguin;
