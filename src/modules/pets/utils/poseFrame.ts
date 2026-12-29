import type IAvatarProps from "../contracts/IAvatarProps";

interface IWeights {
  run: number;
  feed: number;
  rest: number;
  play: number;
  stretch: number;
  pet: number;
}

interface IPose extends IWeights {
  pose: IAvatarProps["pose"];
  started: number;
  lick: number;
  nuzzle: number;
  roll: number;
  open: number;
  stride: number;
  swing: number;
  hop: number;
  nod: number;
  breathe: number;
  wag: number;
  ear: number;
}

function smooth(value: number): number {
  const x = Math.min(1, Math.max(0, value));

  return x * x * (3 - 2 * x);
}

// 趴稳后才翻向一侧，侧卧几次呼吸，再缓缓趴回去。下一次换另一侧。
function sleepRoll(seconds: number): number {
  const t = seconds % 12;

  const side = seconds % 24 < 12 ? 1 : -1;

  return side * smooth((t - 1.8) / 1.6) * smooth((10 - t) / 1.8);
}

// 每轮舔三次，再抬头吞咽。舌头比低头稍迟伸出，抬头前先收起。
function feeding(seconds: number, weight: number): Pick<IPose, "lick" | "nod"> {
  const t = seconds % 3.2;

  const swallow = smooth((t - 1.8) / 0.5) * smooth((3.2 - t) / 0.5);

  const dip = t < 2.4 ? (1 + Math.cos(t * 2 * Math.PI / 0.8)) / 2 : 1;

  const lap = dip * (1 - swallow);

  return {
    lick: smooth((lap - 0.15) / 0.75) * weight,
    nod: (0.78 + 0.22 * lap - 0.21 * swallow) * weight
  };
}

/**
 * 计算一个角色的姿态权重和关节节律。位移、气泡以及动作结束由宿主管理。
 * @param pose 当前动作意图。
 * @param time 有效动画时间，单位为秒。
 * @param previous 前一帧的姿态与动作起点。
 * @param delta 距上次绘制的秒数，首次或静态预览直接采用目标姿态。
 * @param phase 步态周期的相位，桌面随行进距离推进，预览按时间循环。
 * @param petting 照顾中额外叠加抚摸表情，保留正在进行的动作。
 * @returns 新权重与四足交替、呼吸、眼睑等通用节律。
 */
export default function poseFrame(pose: IAvatarProps["pose"], time: number, previous?: IPose, delta = 1, phase = time * 10, petting = false): IPose {
  const started = previous && previous.pose !== pose ? time : previous?.started ?? 0;

  const age = time - started;

  const retain = Math.max(0, 1 - delta * 10);

  const blend = (action: keyof IWeights): number => {
    const target = Number(pose === action || (action === "pet" && petting));

    const last = previous?.[action] ?? target;

    return target + (last - target) * retain;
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

  // 退出动作时从上一帧收回，避免把舌头、头和身体先跳回动作首帧。
  const {
    lick, nod
  } = pose === "feed" ? feeding(age, feed) : {
    lick: (previous?.lick ?? 0) * retain,
    nod: (previous?.nod ?? 0) * retain
  };

  const nuzzle = pose === "pet" || petting
    ? Math.sin(age * 5.6 + 0.7) * pet * (1 - 0.8 * (feed + rest + play))
    : (previous?.nuzzle ?? 0) * retain;

  return {
    ...weights,
    pose,
    started,
    lick,
    nod,
    nuzzle,
    roll: pose === "rest" ? sleepRoll(age) * rest : (previous?.roll ?? 0) * retain,
    open: Math.max(0, blink * (1 - rest - pet - stretch) * (1 - 0.26 * lick)),
    stride: Math.sin(phase) * run,
    swing: Math.cos(phase) * run,
    hop: Math.max(0, Math.sin(time * 6)) * play,
    breathe: Math.sin(time * 2.2) * (1 - run),
    wag: Math.sin(time * 3) * (1 - rest) * (1 - 0.65 * pet) + 0.65 * nuzzle,
    ear: Math.sin(time * 24) * Math.max(0, 0.12 - Math.abs(time % 6 - 2.7) / 2)
  };
}
