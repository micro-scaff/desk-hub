/** 将蓄力、前掌拍击、玩具反弹与四足落地锁定在同一动作时钟。 */
import pulse from "./pulse";

/**
 * 从离地到回落的抛物线，起点和终点都在地面上。
 * @param time 当前时刻，单位为秒。
 * @param start 离地时刻。
 * @param end 着地时刻。
 * @returns 归一化高度，飞行区间外为零。
 */
function flight(time: number, start: number, end: number): number {
  const ratio = (time - start) / (end - start);

  return Math.max(0, 4 * ratio * (1 - ratio));
}

/**
 * 纱线球滚近时由近侧前掌拍向外侧，随后弹跳衰减。
 * @param p 当前帧的骨架与道具参数。
 * @param t 动作内时间，单位为秒。
 * @param stage 成长阶段。
 * @returns {void} 无返回值。
 */
export default function pounce(p: Record<string, number>, t: number, stage: number): void {
  const b = t % 2.48;

  const charge = pulse(b, .08, .5, .57, .74);

  const spring = pulse(b, .54, .73, .78, .97);

  const reach = pulse(b, .63, .94, 1.02, 1.34);

  const air = flight(b, .72, 1.18);

  const height = stage === 1 ? 18 : 16;

  const land = pulse(b, 1.14, 1.28, 1.32, 1.64);

  const rear = pulse(b, 1.21, 1.36, 1.41, 1.71);

  const approach = Math.min(1, b / .96);

  const depart = Math.max(0, Math.min(1, (1.83 - b) / .87));

  const roll = approach ** 1.7 * depart ** 2;

  // 拍中后以相同的位置离开掌尖。第二次着地只保留一小段回弹。
  const bounce = 29 * flight(b, .88, 1.5) + 7 * flight(b, 1.5, 1.86);

  p.ball = 1;
  p.ballX = 237 - 22 * roll;
  p.ballY = 221.5 - bounce;
  p.jump = height * air;
  p.bob += 8 * charge + 7 * land;
  p.front = 5 * charge + 4 * land - 4 * spring;
  p.rear = 5 * charge + 5 * rear - 5 * spring;
  p.shift = -6 * charge + 8 * reach + 4 * land;
  p.headY += 11 * charge + 4 * land + 5 * air;
  p.headX = 2 * charge - 2 * land;
  p.tilt += 12 + 2 * stage + 7 * charge + 11 * air - 4 * land;
  p.pitch += .82 - .14 * air;
  p.gazeY = .97 - .004 * bounce;
  p.gazeX = .74 - .54 * roll;
  p.spine = .58 * charge - .57 * air + .42 * land;
  p.tail -= .43 * charge - .32 * air + .25 * rear;
  p.tip -= .29 * spring - .35 * rear;
  p.earL -= .23 * air;
  p.earR += .19 * air;

  // 近掌先抬再伸，收回时从远掌上方掠过。远掌率先承重，近掌随后落地。
  const sweep = pulse(b, .55, .71, .78, .93) + pulse(b, 1.02, 1.17, 1.24, 1.37);

  const tuck = pulse(b, .69, .88, 1.08, 1.18);

  // 幼猫回收短前臂时，肩胛先上提，为腕部从胸前掠过留出空间。
  p.front -= (stage === 0 ? 6 : 2) * sweep;
  p.ParamStepFR = 49 * reach;
  p.ParamLiftFR = 4 * reach + 26 * sweep;
  p.ParamTiltFR = 16 * reach + 12 * sweep;
  p.ParamDriveFR = .8 * reach;
  p.ParamStepFL = 4 - 23 * tuck;
  p.ParamLiftFL = 8 * tuck;
  p.ParamTiltFL = 16 * tuck;
  p.ParamPressureFL = .3 * charge + land;
  p.ParamPressureFR = pulse(b, 1.36, 1.42, 1.45, 1.7);

  // 两只后脚先压地再错开回收，落地晚于前胸。
  const kick = pulse(b, .72, .89, .97, 1.25);

  const gather = pulse(b, .81, 1.03, 1.09, 1.22);

  p.ParamStepHR = -12 * kick;
  p.ParamStepHL = 5 + 5 * gather;
  p.ParamLiftHR = 7 * kick;
  p.ParamLiftHL = 15 * gather;
  p.ParamTiltHR = 22 * kick;
  p.ParamTiltHL = 13 * gather;
  p.ParamPressureHR = charge + rear;
  p.ParamPressureHL = .83 * charge + .86 * rear;
}
