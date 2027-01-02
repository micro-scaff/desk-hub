/** 进食时先贴近碗口，咬合、收舌和咽喉起伏有各自的时机。 */
import pulse from "./pulse";

/**
 * 三次轻舔之后抬头吞咽，前爪留在碗口外。
 * @param p 当前帧的骨架参数。
 * @param t 动作内时间，单位为秒。
 * @param stage 成长阶段，控制口鼻和食碗的对位。
 * @returns {void} 无返回值。
 */
export default function eat(p: Record<string, number>, t: number, stage: number): void {
  const b = t % 3.63;

  const dip = pulse(b, .04, .62, 2.26, 2.93);

  const lean = pulse(b, 0, .46, 2.37, 3.21);

  const tongue = pulse(b, .61, .78, .84, 1.06) + pulse(b, 1.2, 1.38, 1.41, 1.62) + pulse(b, 1.88, 2, 2.08, 2.23);

  const bite = pulse(b, .5, .72, .86, 1.15) + pulse(b, 1.14, 1.34, 1.48, 1.76) + pulse(b, 1.75, 1.94, 2.15, 2.45);

  const swallow = pulse(b, 2.54, 2.84, 2.92, 3.26);

  const squint = 1 - .19 * tongue - .89 * swallow;

  const small = stage === 0;

  // 前后脚分别留出碗沿和同侧后掌的位置。脖子前探，抬头时只把重心交还后腿。
  const back = small ? 13 : 7;

  p.shift = -back + 4 * lean;
  p.ParamStepFR = small ? -44 : -30;
  p.ParamStepFL = small ? -42 : -27;
  p.ParamStepHR = small ? -26 : -12;
  p.ParamStepHL = small ? -21 : -10;
  p.ParamPressureFR = .18 + .64 * lean;
  p.ParamPressureFL = .14 + .54 * lean;
  p.ParamPressureHR = .48 - .28 * lean;
  p.ParamPressureHL = .36 - .23 * lean;
  p.ParamDriveFR = -.38;
  p.ParamDriveFL = -.25;
  p.front = (small ? -6 : 6 + stage * 3) * lean;
  p.rear = 3 * lean;
  p.spine = .27 * lean;
  p.bob += 4 * lean + 1.5 * bite;

  p.food = 1;
  p.feed = .32 + .68 * dip - .13 * swallow;
  p.headY += (small ? -8 : -12) * dip + 3 * tongue - 3 * swallow;
  p.headX = back + (small ? 7 : 4) * dip - 4 * (1 - lean);
  p.pitch += .71 * p.feed - .48 * swallow;
  p.tilt -= (small ? 8 : 5) * dip;
  p.gazeY = .82 - .49 * swallow;
  p.earL -= .16 * swallow;
  p.earR += .21 * swallow;
  p.eyeL *= squint;
  p.eyeR *= squint;
  p.mouth = .47 * bite + .16 * tongue;
  p.tongue = tongue;
  p.swallow = swallow;
  p.tail -= .18 * dip;
}
