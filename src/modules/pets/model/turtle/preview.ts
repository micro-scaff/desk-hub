/** 小龟的专属动作名称、玩耍展示时长与年龄节拍。 */
import stages from "./stages";

const preview = {
  rates: stages.rates,
  playSeconds: 5.1,
  labels: {
    turn: "pets:animal_look_back_turtle",
    sit: "pets:animal_lower",
    walk: "pets:animal_creep",
    stroll: "pets:animal_crawl",
    trot: "pets:animal_scurry",
    run: "pets:animal_rush",
    stalk: "pets:animal_sneak",
    meow: "pets:animal_peek",
    lick: "pets:animal_purse_lips",
    wash: "pets:animal_wipe_face",
    scratch: "pets:animal_rub_neck",
    roll: "pets:animal_rock_shell",
    pounce: "pets:animal_head_ball"
  }
} as const;

export default preview;
