/** 小鸡的专属动作名称、玩耍展示时长与年龄节拍。 */
import stages from "./stages";

const preview = {
  rates: stages.rates,
  playSeconds: 4.45,
  labels: {
    turn: "pets:animal_look_back_chick",
    sit: "pets:animal_lower",
    lick: "pets:animal_preen",
    wash: "pets:animal_wipe_beak",
    scratch: "pets:animal_groom_wing",
    roll: "pets:animal_lean",
    meow: "pets:animal_chirp_chick",
    pounce: "pets:animal_chase_fly"
  }
} as const;

export default preview;
