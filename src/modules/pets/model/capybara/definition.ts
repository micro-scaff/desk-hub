/** 水豚的图鉴、成长阶段和养成参数。 */
import colors from "../../species/colors";
import type TPetDefinition from "../../species/TPetDefinition";

/**
 * 水豚的默认档案、形象与动作参数。
 */
const capybara: TPetDefinition<"capybara"> = {
  skeleton: "capybara",
  atlasStages: [
    "young",
    "junior",
    "adult"
  ],
  anatomy: "capybara",
  name: "柚子",
  initial: {
    fullness: 78,
    mood: 84,
    energy: 70
  },
  speed: 0.67,
  theme: "rose",
  portrait: {
    x: 132,
    y: 127,
    width: 190
  },
  regions: {
    tip: "muzzle"
  },
  motion: {
    run: "capybara",
    feed: "capybara",
    play: "capybara",
    stride: 0.56,
    period: 0.76,
    tempo: 1
  },
  defaultPalette: 0,
  palette: [
    colors("#c58958", "#8f5634", "#4f3032", "#603937", "plain", "#ffe0ac", "#edba80", "#8b5439", "#8c4d31"),
    colors("#95634a", "#633731", "#543242", "#492b30", "patch", "#f9c293", "#c49172", "#653a2d", "#673428"),
    colors("#e7b377", "#a56e49", "#73402d", "#754336", "spots", "#ffebbf", "#f6d6a2", "#b77552", "#b8865d"),
    colors("#aea29c", "#716369", "#4a334e", "#4e3540", "stripes", "#fff4dd", "#d6cabe", "#6e5350", "#816853")
  ]
};

export default capybara;
