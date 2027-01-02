/** 刺猬的图鉴、成长阶段和养成参数。 */
import colors from "../../species/colors";
import type TPetDefinition from "../../species/TPetDefinition";

/**
 * 刺猬的默认档案、形象与动作参数。
 */
const hedgehog: TPetDefinition<"hedgehog"> = {
  skeleton: "hedgehog",
  atlasStages: [
    "young",
    "junior",
    "adult"
  ],
  anatomy: "hedgehog",
  name: "栗子",
  initial: {
    fullness: 75,
    mood: 84,
    energy: 72
  },
  speed: 0.83,
  theme: "apricot",
  portrait: {
    x: 130,
    y: 129,
    width: 188
  },
  regions: {
    tip: "quills"
  },
  motion: {
    run: "hedgehog",
    feed: "hedgehog",
    play: "hedgehog",
    stride: 0.43,
    period: 0.37,
    tempo: 1
  },
  defaultPalette: 0,
  palette: [
    colors("#af704e", "#6e3929", "#502332", "#51303a", "plain", "#fff3d9", "#ffdfba", "#f2ad8b", "#f8cf9d"),
    colors("#784d4b", "#442633", "#593e48", "#432237", "patch", "#fff4e8", "#ffd8b3", "#d58f74", "#cca69c"),
    colors("#deab70", "#915641", "#765021", "#93524c", "stripes", "#ffeab8", "#ffdcb0", "#e39875", "#fff0ca"),
    colors("#b2a5b5", "#767086", "#57415c", "#8f5759", "spots", "#fffaff", "#e4ddec", "#f4b5b7", "#f5f1fa")
  ]
};

export default hedgehog;
