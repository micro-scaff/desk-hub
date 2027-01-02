/** 雪貂的专属动作名称、玩耍展示时长与年龄节拍。 */
import stages from "./stages";

const preview = {
  rates: stages.rates,
  playSeconds: 4.1,
  labels: {
    turn: "pets:animal_look_back",
    meow: "pets:animal_call",
    roll: "pets:animal_roll_over",
    walk: "pets:animal_amble",
    stalk: "pets:animal_sneak_ferret",
    pounce: "pets:animal_bag_dive",
    lick: "pets:animal_sniff_paw"
  }
} as const;

export default preview;
