/** 仓鼠的专属动作名称、玩耍展示时长与年龄节拍。 */
import stages from "./stages";

const preview = {
  rates: stages.rates,
  playSeconds: 4.2,
  labels: {
    turn: "pets:animal_look_back",
    meow: "pets:animal_squeak",
    roll: "pets:animal_side_roll_hamster",
    tail: "pets:animal_puff_cheeks",
    pounce: "pets:animal_wheel_run"
  }
} as const;

export default preview;
