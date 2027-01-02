/** 小蛇的专属动作名称、玩耍展示时长与年龄节拍。 */
import stages from "./stages";

const preview = {
  rates: stages.rates,
  playSeconds: 4.7,
  labels: {
    turn: "pets:animal_look_back_snake",
    sit: "pets:animal_lower",
    walk: "pets:animal_creep",
    stroll: "pets:animal_crawl",
    trot: "pets:animal_scurry",
    run: "pets:animal_rush",
    stalk: "pets:animal_sneak",
    meow: "pets:animal_flick_tongue",
    lick: "pets:animal_purse_lips",
    wash: "pets:animal_coil_up",
    scratch: "pets:animal_twist",
    roll: "pets:animal_side_curl",
    pounce: "pets:animal_spin_wheel",
    tail: "pets:animal_flick_tail"
  }
} as const;

export default preview;
