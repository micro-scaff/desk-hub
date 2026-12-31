import type poseFrame from "./poseFrame";

interface IStep {
  distance: number;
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

function foot(phase: number, stance: number, run: number): IStep {
  const t = phase - Math.floor(phase);

  const swing = Math.max(0, (t - stance) / (1 - stance));

  // 每轮走过 0.6 个画布宽。支撑时足底相对桌面静止，回摆两端的速度也与地面一致。
  const advance = swing * swing * (3 - 2 * swing);

  const distance = 256 * 0.6 * (advance - t + stance / 2) * run;

  const lift = Math.sin(Math.PI * swing) ** 2 * run;

  return {
    distance,
    lift,
    tilt: lift * (0.14 + 0.43 * Math.cos(swing * Math.PI)),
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

  const slow = Math.max(0, Math.min(1, (period - 510) / 320));

  const stance = 0.5 + 0.055 * slow;

  // 肩和髋分别经过各自的支撑脚。散步时先后越过最高点，小跑时同步起伏。
  const beat = 2 * phase - 0.28;

  const amplitude = (3.4 - 1.15 * slow) * run;

  const shoulder = -amplitude * Math.cos(beat);

  const pelvis = -amplitude * Math.cos(beat - Math.PI * slow);

  return {
    bob: (shoulder + pelvis) / 2,
    pitch: (shoulder - pelvis) / 82,
    head: -amplitude * Math.cos(beat - 0.58) + 0.95 * stride,
    follow: Math.cos(beat - 1.2) * (1 - 0.55 * slow) * run,
    step: (fore, near) => {

      // 散步时后脚先于同侧前脚落地，提速后逐渐变为对角小跑。
      const offset = (fore === near ? 0.5 : 0) + (fore ? 0 : 0.25 * slow);

      return foot(phase / (2 * Math.PI) + stance / 2 - offset, stance, run);
    }
  };
}
