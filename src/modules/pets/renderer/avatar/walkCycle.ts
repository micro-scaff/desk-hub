/** 为二维兼容形象计算步态和头部跟随量。 */
import type poseFrame from "./poseFrame";

interface IStep {
  distance: number;
  drive: number;
  lift: number;
  tilt: number;
  pressure: number;
}

interface ICycle {
  bob: number;
  pitch: number;
  head: number;
  follow: number;
  step: (fore: boolean, near: boolean) => IStep;
}

function foot(phase: number, stance: number, run: number, fore: boolean): IStep {
  const t = phase - Math.floor(phase);

  const swing = Math.max(0, (t - stance) / (1 - stance));

  // 每轮走过 0.6 个画布宽。支撑时足底相对桌面静止，回摆两端的速度也与地面一致。
  const advance = swing * swing * (3 - 2 * swing);

  const distance = 256 * 0.6 * (advance - t + stance / 2) * run;

  const lift = Math.sin(Math.PI * swing) ** 2 * run;

  // 肩胛、髋部先向前送，脚掌稍后才越过支撑腿。着地后根部继续承重后移。
  const drive = Math.sin((t - stance / 2 - .5) * 2 * Math.PI + (fore ? .91 : .57));

  const roll = Math.cos(swing * Math.PI);

  return {
    distance,
    drive: drive * run,
    lift,

    // 前腕回收时垂下趾尖，伸出前掌时反向抬趾。后掌离地稍早，蹬地后先放平。
    tilt: lift * (fore ? .34 + 1.02 * roll : .24 + .83 * roll + .3 * roll * roll),
    pressure: Math.sin(Math.PI * Math.min(1, t / stance)) ** 2 * run
  };
}

/**
 * 从路线时钟推导四足落点、肩髋高差以及头耳跟随量。
 * @param motion 当前步相、侧身权重与一轮步态耗时。
 * @returns 当前帧的重心和四足关节位置。
 */
export default function walkCycle(motion: ReturnType<typeof poseFrame>): ICycle {
  const {
    stride, swing, run, period
  } = motion;

  const phase = Math.atan2(stride, swing);

  // 路线按起步周期选定四拍慢走或两拍小跑，避免中等步速下长短拍交替。
  const walk = period >= 690;

  const stance = walk ? .555 : .51;

  // 肩和髋分别经过各自的支撑脚。散步时先后越过最高点，小跑时同步起伏。
  const beat = 2 * phase - 0.28;

  const amplitude = (walk ? 2.25 : 3.4) * run;

  const shoulder = -amplitude * Math.cos(beat);

  const pelvis = -amplitude * Math.cos(beat - (walk ? Math.PI : 0));

  return {
    bob: (shoulder + pelvis) / 2 - (walk ? .84 * Math.cos(2 * beat - .48) * run : 0),
    pitch: (shoulder - pelvis) / 82,
    head: -amplitude * Math.cos(beat - 0.58) + 0.95 * stride,
    follow: Math.cos(beat - 1.2) * (walk ? .45 : 1) * run,
    step: (fore, near) => {

      const offset = (fore === near ? .5 : 0) + (!fore && walk ? .25 : 0);

      return foot(phase / (2 * Math.PI) + stance / 2 - offset, stance, run, fore);
    }
  };
}
