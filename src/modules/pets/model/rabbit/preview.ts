/** 兔兔的专属动作名称、玩耍展示时长与年龄节拍。 */
import stages from "./stages";

const preview = {
  rates: stages.rates,
  playSeconds: 4.6,
  labels: {
    turn: "pets:animal_look_back",
    meow: "pets:animal_chatter",
    roll: "pets:animal_side_roll",
    tail: "pets:animal_tail_puff",
    run: "pets:animal_bound",
    pounce: "pets:animal_ring_toss"
  }
} as const;

export default preview;
