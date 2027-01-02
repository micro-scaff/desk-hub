/** 豚鼠的专属动作名称、玩耍展示时长与年龄节拍。 */
import stages from "./stages";

const preview = {
  rates: stages.rates,
  playSeconds: 4.45,
  labels: {
    turn: "pets:animal_look_back",
    meow: "pets:animal_wheek",
    roll: "pets:animal_back_rub",
    tail: "pets:animal_wiggle",
    pounce: "pets:animal_daisy_hop"
  }
} as const;

export default preview;
