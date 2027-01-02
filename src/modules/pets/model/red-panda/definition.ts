/** 小熊猫的图鉴、成长阶段和养成参数。 */
import colors from "../../species/colors";
import type TPetDefinition from "../../species/TPetDefinition";

/**
 * 小熊猫的默认档案、形象与动作参数。
 */
const redPanda: TPetDefinition<"red-panda"> = {
  skeleton: "red-panda",
  atlasStages: [
    "young",
    "junior",
    "adult"
  ],
  anatomy: "red-panda",
  name: "团子",
  initial: {
    fullness: 73,
    mood: 85,
    energy: 74
  },
  speed: 0.92,
  theme: "apricot",
  portrait: {
    x: 138,
    y: 114,
    width: 192
  },
  shape: {
    bodyLength: .97,
    legLength: 70,
    legWidth: 1,
    headScale: .76,
    tailLength: 104,
    tailVolume: .88
  },
  regions: {},
  motion: {
    run: "red-panda",
    feed: "red-panda",
    play: "red-panda",
    stride: 0.55,
    period: 0.67,
    tempo: 0.84
  },
  defaultPalette: 0,
  palette: [
    colors("#d96534", "#793429", "#622f23", "#4e3134", "plain", "#fff2d6", "#69413f", "#553435", "#88392b"),
    colors("#ba4d32", "#572535", "#804130", "#412433", "patch", "#fff1d6", "#502f39", "#462934", "#632736"),
    colors("#ec9147", "#954033", "#6e3830", "#653537", "stripes", "#fff6d8", "#814738", "#763533", "#a44b32"),
    colors("#c69289", "#774553", "#784253", "#72343e", "spots", "#fff6f5", "#694555", "#54313f", "#8a4e5c")
  ]
};

export default redPanda;
