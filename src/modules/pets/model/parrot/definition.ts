/** 鹦鹉的图鉴、成长阶段和养成参数。 */
import colors from "../../species/colors";
import type TPetDefinition from "../../species/TPetDefinition";

/**
 * 鹦鹉的默认档案、形象与动作参数。
 */
const parrot: TPetDefinition<"parrot"> = {
  skeleton: "parrot",
  atlasStages: [
    "young",
    "junior",
    "adult"
  ],
  anatomy: "parrot",
  name: "青柠",
  initial: {
    fullness: 72,
    mood: 88,
    energy: 80
  },
  speed: 1.18,
  theme: "lemon",
  portrait: {
    x: 132,
    y: 101,
    width: 180
  },
  regions: {
    base: "feathers",
    ink: "wings",
    nose: "beak",
    tip: "tail",
    fluffy: "crest"
  },
  motion: {
    run: "parrot",
    feed: "parrot",
    play: "parrot",
    stride: 1 / 1.36,
    period: 0.56,
    tempo: 1
  },
  defaultPalette: 0,
  palette: [
    colors("#7fcf74", "#187778", "#674232", "#ff9442", "stripes", "#ffe166", "#d1ed7c", "#ee9965", "#2878af"),
    colors("#69bbdf", "#3661a0", "#484462", "#e2a25e", "patch", "#fffdf2", "#bfedff", "#d99483", "#304899"),
    colors("#adb3c4", "#4e566e", "#634336", "#d09c78", "spots", "#ffe379", "#eee5d4", "#d5907c", "#636682"),
    colors("#ff7858", "#913959", "#543234", "#ffd292", "patch", "#ffbb47", "#ffd966", "#be806f", "#277dae")
  ]
};

export default parrot;
