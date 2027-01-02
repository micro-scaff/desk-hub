/** 蜜袋鼯的专属动作名称、玩耍展示时长与年龄节拍。 */
import stages from "./stages";

const preview = {
  rates: stages.rates,
  playSeconds: 4.6,
  labels: {
    turn: "pets:animal_look_back",
    meow: "pets:animal_call",
    roll: "pets:animal_roll_over",
    walk: "pets:animal_climb",
    trot: "pets:animal_hop",
    run: "pets:animal_glide",
    pounce: "pets:animal_catch_star",
    lick: "pets:animal_groom"
  }
} as const;

export default preview;
