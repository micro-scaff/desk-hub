/** 水豚的专属动作名称、玩耍展示时长与年龄节拍。 */
import stages from "./stages";

const preview = {
  rates: stages.rates,
  playSeconds: 5.3,
  labels: {
    turn: "pets:animal_look_back",
    meow: "pets:animal_hum",
    roll: "pets:animal_recline",
    tail: "pets:animal_ear_flick",
    pounce: "pets:animal_yuzu_bath",
    lick: "pets:animal_lick_lips",
    wash: "pets:animal_rub_face",
    scratch: "pets:animal_scratch_ear"
  }
} as const;

export default preview;
