/** 布丁的专属动作名称、玩耍展示时长与年龄节拍。 */
import stages from "./stages";

const preview = {
  rates: stages.rates,
  playSeconds: 4.05,
  labels: {
    turn: "pets:animal_look_back",
    meow: "pets:animal_bark",
    roll: "pets:animal_roll_over",
    pounce: "pets:animal_catch_disc"
  }
} as const;

export default preview;
