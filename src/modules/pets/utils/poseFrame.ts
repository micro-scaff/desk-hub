import type IAvatarProps from "../avatars/contracts/IAvatarProps";

interface IWeights {
  run: number;
  feed: number;
  rest: number;
  play: number;
  stretch: number;
  pet: number;
}

interface IPose extends IWeights {
  open: number;
  stride: number;
  swing: number;
  hop: number;
  nod: number;
  breathe: number;
  wag: number;
  ear: number;
}

/**
 * 计算一个角色的姿态权重和关节节律。位移、气泡以及动作结束由宿主管理。
 * @param pose 当前动作意图。
 * @param time 有效动画时间，单位为秒。
 * @param previous 前一帧的动作权重。
 * @param delta 距上次绘制的秒数，首次或静态预览直接采用目标姿态。
 * @param phase 步态周期的相位，桌面随行进距离推进，预览按时间循环。
 * @returns 新权重与四足交替、呼吸、眼睑等通用节律。
 */
export default function poseFrame(pose: IAvatarProps["pose"], time: number, previous?: IWeights, delta = 1, phase = time * 10): IPose {
  const blend = (action: keyof IWeights): number => {
    const target = Number(pose === action);

    const last = previous?.[action] ?? target;

    return target + (last - target) * Math.max(0, 1 - delta * 10);
  };

  const weights = {
    run: blend("run"),
    feed: blend("feed"),
    rest: blend("rest"),
    stretch: blend("stretch"),
    play: blend("play"),
    pet: blend("pet")
  };

  const {
    run, feed, rest, stretch, play, pet
  } = weights;

  const blink = Math.min(1, Math.abs(time % 4.25 - 3.8) * 8);

  return {
    ...weights,
    open: Math.max(0, blink * (1 - rest - pet - stretch)),
    stride: Math.sin(phase) * run,
    swing: Math.cos(phase) * run,
    hop: Math.max(0, Math.sin(time * 6)) * play,
    nod: (0.85 + 0.15 * Math.sin(time * 9)) * feed,
    breathe: Math.sin(time * 2.2) * (1 - run),
    wag: Math.sin(time * 3) * (1 - rest),
    ear: Math.sin(time * 24) * Math.max(0, 0.12 - Math.abs(time % 6 - 2.7) / 2)
  };
}
