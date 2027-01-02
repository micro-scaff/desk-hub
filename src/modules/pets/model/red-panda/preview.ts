/** 小熊猫的专属动作名称、玩耍展示时长与年龄节拍。 */
import stages from "./stages";

const preview = {
  rates: stages.rates,
  playSeconds: 4.6,
  labels: {
    turn: "pets:animal_look_back",
    meow: "pets:animal_call",
    roll: "pets:animal_roll_over",
    pounce: "pets:animal_hug_toy",
    lick: "pets:animal_sniff_paw",
    cuddle: "pets:animal_paws_up"
  }
} as const;

export default preview;
