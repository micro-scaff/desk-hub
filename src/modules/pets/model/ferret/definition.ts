/** 雪貂的图鉴、成长阶段和养成参数。 */
import colors from "../../species/colors";
import type TPetDefinition from "../../species/TPetDefinition";

/**
 * 雪貂的默认档案、形象与动作参数。
 */
const ferret: TPetDefinition<"ferret"> = {
  skeleton: "ferret",
  atlasStages: [
    "young",
    "junior",
    "adult"
  ],
  anatomy: "ferret",
  name: "麦芽",
  initial: {
    fullness: 70,
    mood: 82,
    energy: 77
  },
  speed: 1.13,
  theme: "rose",
  portrait: {
    x: 135,
    y: 127,
    width: 178
  },
  shape: {
    bodyLength: .79,
    legLength: 61,
    legWidth: .77,
    headScale: .68,
    tailLength: 84,
    tailVolume: .88
  },
  regions: {},
  motion: {
    run: "ferret",
    feed: "ferret",
    play: "ferret",
    stride: 0.51,
    period: 0.38,
    tempo: 1.19
  },
  defaultPalette: 0,
  palette: [
    colors("#c19271", "#62382c", "#613738", "#c96469", "patch", "#fff7e6", "#ffecd8", "#77513e", "#644235"),
    colors("#fff6f0", "#e8c9c4", "#813a53", "#ed939a", "plain", "#ffffff", "#fcf3ea", "#e4b1a7", "#f1d9c3"),
    colors("#c97748", "#8e4631", "#713c35", "#9e544a", "stripes", "#fff4e7", "#fbe0bc", "#834432", "#763832"),
    colors("#c4c5d5", "#626379", "#506086", "#584050", "spots", "#ffedf2", "#e3e2ef", "#666078", "#535168")
  ]
};

export default ferret;
