/** 根据头、躯干和支撑脚的先后关系编排原地姿态。 */
import type TCatAction from "../TCatAction";
import pulse from "./pulse";
import recline from "./recline";
import settle from "./settle";

/**
 * 轮流向前探爪，胸部下沉，腰背向后拉开。恢复时先撑起胸口，再交替收掌。
 * @param p 当前骨架参数。
 * @param t 伸展周期内的秒数。
 * @param stage 成长阶段。
 * @returns {void} 无返回值。
 */
function stretch(p: Record<string, number>, t: number, stage: number): void {
  const far = pulse(t, .08, .58, 3.1, 3.57);

  const near = pulse(t, .62, 1.06, 2.63, 3.05);

  const bow = pulse(t, .45, 1.42, 2.18, 3.03);

  const push = pulse(t, .65, 1.72, 2.29, 3.33);

  const release = pulse(t, 2.58, 3.11, 3.24, 3.83);

  const length = stage === 0 ? 24 : (stage === 1 ? 35 : 38);

  const reach = Math.sin(Math.PI * near);

  const follow = Math.sin(Math.PI * far);

  p.stretch = bow;
  p.ParamStepFR = length * near;
  p.ParamStepFL = (length + 2) * far;
  p.ParamLiftFR = 10 * reach ** 2;
  p.ParamLiftFL = 8 * follow ** 2;
  p.ParamTiltFR = -12 * reach ** 2;
  p.ParamTiltFL = -9 * follow ** 2;
  p.ParamPressureFL = .72 * push + .43 * reach;
  p.ParamPressureFR = .9 * push + .51 * follow;
  p.ParamPressureHR = .52 * push;
  p.ParamPressureHL = .6 * push;
  p.shift -= 6 * push;
  p.front += (stage === 0 ? -2 : 9) * bow;
  p.rear -= 4 * push;
  p.headX += 8 * bow;
  p.headY += (stage === 0 ? 7 : 20) * bow - 3 * release;
  p.pitch += .72 * bow;
  p.tilt += 6 * bow - 2.5 * follow;
  p.spine = -.68 * push + .44 * release;
  p.eyeL *= 1 - bow;
  p.eyeR *= 1 - bow;
  p.tail += .46 * push;
  p.tip -= .51 * pulse(t, .95, 1.65, 2.61, 3.47);
}

/**
 * 哈欠的吸气、仰头张口、收舌合颌和回落，耳根与胸口跟随呼吸。
 * @param p 当前骨架参数。
 * @param t 哈欠周期内的秒数。
 * @param stage 成长阶段。
 * @returns {void} 无返回值。
 */
function yawn(p: Record<string, number>, t: number, stage: number): void {
  const inhale = pulse(t, .01, .63, 1.16, 2.24);

  const close = pulse(t, .08, .51, 2.04, 2.69);

  const jaw = pulse(t, .38, 1.15, 1.39, 2.13);

  const lower = pulse(t, 1.8, 2.37, 2.4, 3.02);

  const nod = pulse(t, 2.29, 2.62, 2.66, 3.16);

  p.tilt -= (stage === 0 ? 10 : 13) * inhale;
  p.pitch += -.73 * jaw + .43 * lower;
  p.headY += -3 * inhale + 6 * lower;
  p.headX -= 4 * inhale;
  p.front -= 2.6 * inhale;
  p.eyeL *= 1 - close;
  p.eyeR *= 1 - close;
  p.mouth = jaw;
  p.yawn = jaw;
  p.tongue = .69 * pulse(t, .81, 1.33, 1.53, 1.94);
  p.earL -= .39 * jaw;
  p.earR += .46 * jaw - .26 * nod;
  p.bob += 2.3 * lower;
  p.breath = .25 * p.breath + .72 * inhale - .59 * lower;
  p.ParamPressureFL = .48 * lower;
  p.ParamPressureFR = .61 * lower;
  p.tail *= 1 - .58 * inhale;
}

/**
 * 在标准动作时钟上选择关节的关键姿势，各阶段使用各自的运动幅度。
 * @param p 本帧待写入的动作参数。
 * @param action 原地动作名称。
 * @param t 动作累计秒数。
 * @param stage 当前年龄。
 * @returns {void} 无返回值。
 */
export default function posture(p: Record<string, number>, action: TCatAction, t: number, stage: number): void {
  switch (action) {
    case "sit":
    case "rise": {
      settle(p, action, t, stage);

      break;
    }
    case "stretch": {
      stretch(p, t % 4.3, stage);

      break;
    }
    case "yawn": {
      yawn(p, t % 4, stage);

      break;
    }
    default: {
      recline(p, action, t, stage);
    }
  }
}
