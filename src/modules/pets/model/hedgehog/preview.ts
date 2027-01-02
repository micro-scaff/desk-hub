/** 刺猬的专属动作名称、玩耍展示时长与年龄节拍。 */
import stages from "./stages";

const preview = {
  rates: stages.rates,
  playSeconds: 4.7,
  labels: {
    turn: "pets:animal_look_back",
    meow: "pets:animal_sniff",
    roll: "pets:animal_curl_up",
    tail: "pets:animal_shake_quills",
    pounce: "pets:animal_nudge_nut",
    lick: "pets:animal_lick_nose",
    wash: "pets:animal_rub_nose",
    scratch: "pets:animal_scratch_back"
  }
} as const;

export default preview;
