/** 降低动态效果时展示各动作最具辨识度的时刻，单位为秒。 */
import type TModelAction from "../types/action/TModelAction";

const poster: Record<TModelAction, number> = {
  idle: 0,
  breathe: .6,
  blink: .55,
  look: .98,
  tail: .48,
  start: .65,
  walk: .36,
  stroll: .23,
  trot: .15,
  run: .2,
  stalk: .43,
  turn: 1.15,
  stop: .78,
  sit: 1.52,
  rise: 1.3,
  sleep: 1.89,
  stretch: 1.42,
  yawn: 1.31,
  meow: .76,
  pet: .42,
  nuzzle: .55,
  carry: .68,
  struggle: 1.06,
  lick: 1.4,
  wash: 1.67,
  scratch: 1.42,
  roll: 1.5,
  feed: .92,
  pounce: 1.21,
  cuddle: .67,
  pretend: 1.93
};

export default poster;
