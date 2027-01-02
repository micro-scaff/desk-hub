/** 计算二维兼容形象的动作权重和当前姿态。 */
import type IAvatarProps from "./IAvatarProps";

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
  gaze: number;
  period: number;
  stride: number;
  swing: number;
  hop: number;
  crouch: number;
  bat: number;
  nod: number;
  breathe: number;
  wag: number;
  tip: number;
  ear: number;
}

function smooth(value: number): number {
  const x = Math.min(1, Math.max(0, value));

  return x * x * (3 - 2 * x);
}

// 先转眼，再稍停；左右两次张望的幅度、时长有意错开。
function glance(seconds: number): number {
  const t = seconds % 9;

  return smooth((t - 1.2) / 0.24) * smooth((2.8 - t) / 0.42)
    - 0.86 * smooth((t - 5.5) / 0.34) * smooth((6.7 - t) / 0.33);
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
 * @param period 路线每轮步态的毫秒数，停步时保留上一次步频直到收脚。
 * @returns 新权重与四足交替、呼吸、眼睑等通用节律。
 */
export default function poseFrame(pose: IAvatarProps["pose"], time: number, previous?: IPose, delta = 1, phase = time * 10, petting = false, period = 500): IPose {
  const started = previous && previous.pose !== pose ? time : previous?.started ?? 0;

  const age = time - started;

  const changingGait = pose === "run" || (previous?.run ?? 0) > 0.01;

  const retain = Math.max(0, 1 - delta * (changingGait ? 8 : 10));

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

  const blink = smooth((Math.abs(time % 4.25 - 3.8) - 0.025) / 0.12);

  const gaze = pose === "idle" ? glance(age) : (previous?.gaze ?? 0) * retain;

  // 玩耍时先屈腿蓄力，飞行高度按抛物线变化，触地时再缓冲一次。
  const jump = age % 1;

  const air = Math.max(0, 1 - ((jump - 0.44) / 0.22) ** 2);

  const load = smooth(jump / 0.15) * smooth((0.24 - jump) / 0.09)
    + 0.8 * smooth((jump - 0.63) / 0.1) * smooth((0.95 - jump) / 0.22);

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

  const stride = pose === "run" ? Math.sin(phase) * run : (previous?.stride ?? 0) * retain;

  const swing = pose === "run" ? Math.cos(phase) * run : (previous?.swing ?? 0) * retain;

  return {
    ...weights,
    pose,
    started,
    gaze,
    lick,
    nod,
    nuzzle,
    roll: pose === "rest" ? sleepRoll(age) * rest : (previous?.roll ?? 0) * retain,
    open: Math.max(0, blink * (1 - rest - pet - stretch) * (1 - 0.26 * lick)),
    period: pose === "run" ? period : previous?.period ?? period,
    stride,
    swing,
    hop: pose === "play" ? air * play : (previous?.hop ?? 0) * retain,
    crouch: pose === "play" ? load * play : (previous?.crouch ?? 0) * retain,
    bat: pose === "play" ? (jump + 0.63) % 1 : previous?.bat ?? 0,
    breathe: Math.sin(time * 2.2) * (1 - run - rest) + Math.sin(age * 1.65) * rest,
    wag: Math.sin(time * 3) * (1 - rest) * (1 - 0.65 * pet) + 0.65 * nuzzle,
    tip: Math.sin(time * 3 - 0.85) * (1 - rest - run) + Math.sin(age * 1.65) * 0.21 * rest + 0.72 * stride - 0.45 * swing,
    ear: Math.sin(time * 24) * Math.max(0, 0.12 - Math.abs(time % 6 - 2.7) / 2)
  };
}
