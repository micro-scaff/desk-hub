/** 松鼠的专属动作名称、玩耍展示时长与年龄节拍。 */
import stages from "./stages";

const preview = {
  rates: stages.rates,
  playSeconds: 4.4,
  labels: {
    turn: "pets:animal_look_back",
    meow: "pets:animal_call",
    roll: "pets:animal_roll_over",
    walk: "pets:animal_skip",
    run: "pets:animal_bound_squirrel",
    pounce: "pets:animal_toss_cone",
    lick: "pets:animal_groom"
  }
} as const;

export default preview;
