/** 狐狸的专属动作名称、玩耍展示时长与年龄节拍。 */
import stages from "./stages";

const preview = {
  rates: stages.rates,
  playSeconds: 4.55,
  labels: {
    turn: "pets:animal_look_back",
    meow: "pets:animal_call",
    roll: "pets:animal_roll_over",
    pounce: "pets:animal_leaf_leap"
  }
} as const;

export default preview;
