import colors from "./colors";
import type TPetDefinition from "./TPetDefinition";

/**
 * 兔兔的默认档案、形象与动作参数。
 */
const rabbit: TPetDefinition<"small"> = {
  skeleton: "small",
  anatomy: "rabbit",
  name: "糯米",
  initial: {
    fullness: 72,
    mood: 78,
    energy: 82
  },
  speed: 1.12,
  theme: "rose",
  portrait: {
    x: 132,
    y: 101,
    width: 192
  },
  head: {
    x: 132,
    y: 128,
    eye: 0.98,
    gap: 33,
    ear: 27,
    top: -25
  },
  regions: {},
  motion: {
    run: "rabbit",
    feed: "rabbit",
    play: "rabbit",
    stride: 0.82,
    period: 0.66,
    tempo: 1
  },
  defaultPalette: 0,
  palette: [
    colors("#fff2e6", "#dfa990", "#814256", "#e48b86", "plain"),
    colors("#d6a075", "#8c573e", "#604044", "#ab6a66", "patch"),
    colors("#afb9ca", "#747690", "#425579", "#b16b77", "spots"),
    colors("#fff9ec", "#483740", "#442838", "#e99094", "patch")
  ]
};

export default rabbit;
