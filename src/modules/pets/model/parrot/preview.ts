/** 鹦鹉的专属动作名称、玩耍展示时长与年龄节拍。 */
import stages from "./stages";

const preview = {
  rates: stages.rates,
  playSeconds: 4.2,
  labels: {
    turn: "pets:animal_look_back_parrot",
    sit: "pets:animal_lower",
    lick: "pets:animal_preen",
    wash: "pets:animal_wipe_beak",
    scratch: "pets:animal_groom_wing",
    roll: "pets:animal_lean",
    meow: "pets:animal_chirp_parrot",
    walk: "pets:animal_float",
    stroll: "pets:animal_cruise",
    trot: "pets:animal_flap",
    run: "pets:animal_dash",
    stalk: "pets:animal_fly_low",
    pounce: "pets:animal_ring_bell"
  }
} as const;

export default preview;
