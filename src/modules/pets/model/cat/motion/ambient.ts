/** 提供完整骨架参数底板，呼吸、耳尖、眨眼和尾巴各自计时。 */
import pulse from "./pulse";

/**
 * 在闭眼后停留一小段时间，睁开的速度略慢于闭合。
 * @param t 待机时钟，单位为秒。
 * @returns 眼睛张开权重。
 */
function eyelid(t: number): number {
  const beat = t % 13;

  return 1 - pulse(beat, 1.82, 1.94, 2, 2.15) - pulse(beat, 5.62, 5.75, 5.87, 6.09)
    - pulse(beat, 9.94, 10.04, 10.11, 10.24) - .76 * pulse(beat, 10.36, 10.44, 10.51, 10.67);
}

/**
 * 保持长期节奏连续，动作之间只混合附加姿态。
 * @param t 自本次挂载起的有效动画时间，单位为秒。
 * @param stage 幼年、成长和成年三种阶段。
 * @returns 叠加动作之前的独立关节值。
 */
export default function ambient(t: number, stage: number): Record<string, number> {

  // 吸气短于呼气。胸廓与头颈共用一个相位，脊柱和颈部依次消化起伏。
  const phase = (2.13 - .095 * stage) * t + .13 * Math.sin(.98 * t);

  const breath = Math.sin(phase + .19 * Math.sin(phase));

  const wag = (2.1 - stage * .24) * t + .37 * Math.sin(.74 * t);

  const ear = t % 9.4;

  const alert = pulse(ear, 3.15, 3.34, 3.41, 3.88) - .38 * pulse(ear, 3.6, 3.9, 3.95, 4.23);

  const listen = pulse(ear, 6.07, 6.33, 6.51, 7.05);

  return {
    breath,
    bob: -.19 * breath,
    jump: 0,
    spine: 0,
    walk: 0,
    sprint: 0,
    shift: 0,
    front: 0,
    rear: 0,
    balance: 0,
    turn: 0,
    low: 0,
    meow: 0,
    yawn: 0,
    swallow: 0,
    sit: 0,
    lie: 0,
    resting: 0,
    stretch: 0,
    roll: 0,
    drag: 0,
    scratch: 0,
    paw: 0,
    headX: 0,
    headY: .74 * breath - .24 * Math.sin(phase - .43),
    tilt: .62 * Math.sin(t * 1.24),
    yaw: 0,
    pitch: -.035 * breath,
    eyeL: eyelid(t),
    eyeR: eyelid(t + .018),
    gazeX: 0,
    gazeY: 0,
    earL: .036 * breath + .38 * alert - .12 * listen,
    earR: -.045 * breath - .08 * alert + .4 * listen,
    tail: .26 * Math.sin(wag) + .1 * Math.sin(.88 * t),
    tip: .42 * Math.sin(wag - .69) + .14 * Math.sin(2.89 * t),
    mouth: 0,
    tongue: 0,
    blush: 0,
    food: 0,
    feed: 0,
    ball: 0,
    ballX: 222,
    ballY: 224,
    ParamDriveFL: 0,
    ParamDriveFR: 0,
    ParamDriveHL: 0,
    ParamDriveHR: 0,
    ParamStepFL: 0,
    ParamStepFR: 0,
    ParamStepHL: 0,
    ParamStepHR: 0,
    ParamLiftFL: 0,
    ParamLiftFR: 0,
    ParamLiftHL: 0,
    ParamLiftHR: 0,
    ParamTiltFL: 0,
    ParamTiltFR: 0,
    ParamTiltHL: 0,
    ParamTiltHR: 0,
    ParamPressureFL: 0,
    ParamPressureFR: 0,
    ParamPressureHL: 0,
    ParamPressureHR: 0
  };
}
