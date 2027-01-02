/** 松鼠的图鉴、成长阶段和养成参数。 */
import colors from "../../species/colors";
import type TPetDefinition from "../../species/TPetDefinition";

/**
 * 松鼠的默认档案、形象与动作参数。
 */
const squirrel: TPetDefinition<"squirrel"> = {
  skeleton: "squirrel",
  atlasStages: [
    "young",
    "junior",
    "adult"
  ],
  anatomy: "squirrel",
  name: "松子",
  initial: {
    fullness: 71,
    mood: 84,
    energy: 77
  },
  speed: 1.1,
  theme: "lilac",
  portrait: {
    x: 146,
    y: 110,
    width: 196
  },
  regions: {},
  motion: {
    run: "squirrel",
    feed: "squirrel",
    play: "squirrel",
    stride: 0.83,
    period: 0.57,
    tempo: 1
  },
  defaultPalette: 0,
  palette: [
    colors("#e88342", "#8e422d", "#774030", "#673039", "stripes", "#fff1cb", "#ffdfab", "#ffcf8a", "#fff2ca"),
    colors("#925239", "#5a3034", "#542c3b", "#511e32", "patch", "#ffebc8", "#ffe1a9", "#d79462", "#643231"),
    colors("#d7aa6a", "#815534", "#553030", "#703c3b", "spots", "#fbf4d4", "#f8e2b5", "#feda9d", "#b77651"),
    colors("#e5e4f2", "#a998b1", "#535473", "#cf7980", "plain", "#fffcfb", "#f7ece2", "#e7c5bc", "#ffffff")
  ]
};

export default squirrel;
