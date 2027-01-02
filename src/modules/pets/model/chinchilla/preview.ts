/** 龙猫的专属动作名称、玩耍展示时长与年龄节拍。 */
import stages from "./stages";

const preview = {
  rates: stages.rates,
  playSeconds: 4.95,
  labels: {
    turn: "pets:animal_look_back",
    meow: "pets:animal_chirp",
    roll: "pets:animal_roll_over",
    tail: "pets:animal_tail_swish",
    pounce: "pets:animal_dust_bath",
    run: "pets:animal_bounce"
  }
} as const;

export default preview;
