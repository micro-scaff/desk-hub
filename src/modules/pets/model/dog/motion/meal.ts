/** 狗狗的叼食与吞咽动作。 */
import type IAvatarProps from "../../../types/avatar/IAvatarProps";
import pulse from "../../../utils/math/pulse";

/**
 * 犬只抬头咬碎颗粒，嘴、耳、尾随吞咽停顿。
 * @param input 宠物身份和成长阶段。
 * @param time 进食时长。
 * @returns 低头、舔食与吞咽姿态。
 */
export default function meal(input: IAvatarProps, time: number): Record<string, number> {
  const beat = time * Math.PI * 2;

  const wag = beat / 1.18;

  const swallow = pulse(time % 3.2, 1.8, 2.3, 2.7, 3.2);

  const chewCycle = .5 + .5 * Math.cos(beat / .8);

  const nod = .78 + .22 * chewCycle * (1 - swallow) - .21 * swallow;

  // 先看向下一口，鼻尖随后移到碗里相邻的粮粒上，吞咽时回正。
  const sweep = Math.PI * time / 1.6;

  const search = Math.cos(sweep) * (1 - swallow);

  // 狗狗迅速叼起粮粒，抬头左右换边嚼两下。
  const scoop = pulse(chewCycle, .15, .9, 1, 2) ** 3 * (1 - swallow);

  const raised = (1 - scoop) * (1 - swallow);

  const chew = raised * Math.cos(beat * 1.25) ** 2;

  const side = Math.cos(beat / 1.6 - Math.PI / 2) * raised;

  // 舔到食物时合眼，抬头吞咽后再睁开。
  const open = Math.max(0, 1 - 1.6 * scoop - 1.25 * swallow);

  return {
    ParamFeed: 1,
    ParamHeadY: -5 + 54 * nod + input.stage * 2.5 - 15 * raised + 4 * chew - (17 * swallow),
    ParamHeadX: -2 + 8 * search + 7 * side,
    ParamHeadScale: 0.91,
    ParamAngleX: 0.2 * search,
    ParamAngleY: 0.82 * nod - .54 * raised,
    ParamAngleZ: -2 * search + 8 * side + 2 * chew,
    ParamPitch: 4 * nod,
    ParamBreath: swallow,

    // 两只前掌分落碗的两侧，后脚收进腹下。
    ParamStepFL: -34,
    ParamStepFR: 41,
    ParamStepHL: 15,
    ParamStepHR: -9,
    ParamMouthOpenY: 0.95 * scoop + .83 * chew,
    ParamChew: .46 * raised + .54 * chew,
    ParamTongue: scoop,
    ParamSmile: 0.5,
    ParamEarL: 0.34 * scoop - 0.3 * swallow - .41 * side,
    ParamEarR: 0.29 * scoop - 0.23 * swallow + .41 * side,
    ParamEyeBallX: 0.72 * Math.cos(sweep + 0.32),
    ParamEyeBallY: 0.75,
    ParamEyeLOpen: open,
    ParamEyeROpen: open,
    ParamTail: .65 * Math.sin(1.7 * wag)
  };
}
