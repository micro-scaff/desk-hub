/** 两声间隔的呼唤，吸气、抬头、开口、收舌和落肩各自错开。 */
import profiles from "../stages/profiles";
import pulse from "./pulse";
import restingStance from "./restingStance";

/**
 * 幼猫先探身，成长期立稳四足发声，成年猫坐着轻唤。
 * @param p 当前帧的骨架参数。
 * @param t 动作内时间，单位为秒。
 * @param stage 成长阶段，省略时按成长期演出。
 * @returns {void} 无返回值。
 */
export default function meow(p: Record<string, number>, t: number, stage = 1): void {
  restingStance(p, "meow", stage, t);
  const b = t % 4.32;

  const {
    curiosity
  } = profiles[stage];

  const reply = .89 - .17 * stage;

  const inhale = pulse(b, 0, .28, .35, .69) + reply * pulse(b, 1.42, 1.73, 1.79, 2.05);

  const call = pulse(b, .39, .69, .87, 1.31) + reply * pulse(b, 1.82, 2, 2.09, 2.42);

  const chin = pulse(b, .25, .59, 1, 1.54) + reply * pulse(b, 1.64, 1.93, 2.19, 2.66);

  const tongue = pulse(b, .54, .77, .87, 1.19) + reply * pulse(b, 1.94, 2.09, 2.14, 2.3);

  const close = pulse(b, .62, .88, 1.01, 1.42) + reply * pulse(b, 1.99, 2.16, 2.2, 2.51);

  const active = pulse(b, 0, .35, 2.48, 2.92);

  const breath = .78 * inhale - .56 * call;

  p.breath += (breath - p.breath) * active;
  p.front -= 1.9 * inhale;
  p.headY -= chin * 3.5;
  p.headX += 3.2 * chin * curiosity;
  p.shift += 2.4 * call * curiosity;
  p.pitch -= .44 * chin;
  p.gazeY -= .31 * chin;
  p.tilt -= 7.4 * chin;
  p.meow = call;
  p.mouth = (.835 - .058 * stage) * call;
  p.tongue = .38 * tongue;
  p.eyeL += (1 - p.eyeL) * active - .26 * close;
  p.eyeR += (1 - p.eyeR) * active - .28 * close;
  p.earR -= .27 * inhale;
  p.earL += .19 * chin;
  p.blush = .31 * call;
  p.tip += .28 * close;
}
