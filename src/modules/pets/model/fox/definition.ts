/** 狐狸的图鉴、成长阶段和养成参数。 */
import colors from "../../species/colors";
import type TPetDefinition from "../../species/TPetDefinition";

/**
 * 狐狸的默认档案、形象与动作参数。
 */
const fox: TPetDefinition<"fox"> = {
  skeleton: "fox",
  atlasStages: [
    "young",
    "junior",
    "adult"
  ],
  anatomy: "fox",
  name: "枫叶",
  initial: {
    fullness: 70,
    mood: 79,
    energy: 77
  },
  speed: 1.14,
  theme: "mint",
  portrait: {
    x: 139,
    y: 102,
    width: 198
  },
  shape: {
    bodyLength: .97,
    legLength: 70,
    legWidth: 1,
    headScale: .76,
    tailLength: 110,
    tailVolume: .88
  },
  regions: {},
  motion: {
    run: "fox",
    feed: "fox",
    play: "fox",
    stride: 0.64,
    period: 0.51,
    tempo: 1
  },
  defaultPalette: 0,
  palette: [
    colors("#f38a36", "#9e4230", "#955027", "#492c31", "plain", "#fff8e5", "#fff1d6", "#5c3933", "#fff4d5"),
    colors("#f4f5fe", "#b4badd", "#5292b5", "#674652", "spots", "#ffffff", "#eef6ff", "#a2abc9", "#ffffff"),
    colors("#868397", "#473d55", "#6e7593", "#332433", "patch", "#fffaff", "#f1ebf8", "#453346", "#f1eefc"),
    colors("#eeb764", "#955f38", "#67432d", "#69413b", "stripes", "#fff6cf", "#fce2ad", "#b86d41", "#56302d")
  ]
};

export default fox;
