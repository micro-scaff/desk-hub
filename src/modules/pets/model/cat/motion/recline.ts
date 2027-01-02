/** 伏睡、装睡时头部与前掌保持接触。翻身由后肢发力，腰背带动肩胛。 */
import ease from "../../../utils/math/ease";
import type TCatAction from "../TCatAction";
import pulse from "./pulse";

/**
 * 分段收肢后侧翻，在腹部朝上时短暂停留，回正后分前后腿支撑地面。
 * @param p 当前骨架参数。
 * @param t 一轮翻身内的秒数。
 * @param stage 成长阶段。
 * @returns {void} 无返回值。
 */
function roll(p: Record<string, number>, t: number, stage: number): void {
  const lie = pulse(t, .04, .61, 2.96, 3.8);

  const coil = pulse(t, .28, .67, .75, 1.31);

  const press = pulse(t, 2.26, 2.66, 2.83, 3.39);

  const turn = .5 * ease((t - .58) / .91) + .5 * ease((t - 1.74) / .94);

  const push = pulse(t, .55, .82, .84, 1.12);

  const beat = Math.sin(Math.PI * 2 * turn);

  const load = stage === 2 ? 1 : .78;

  p.lie = lie;
  p.roll = turn;
  p.bob += 2.1 * (coil + press) * load;
  p.shift = -3.4 * coil + 2.8 * press;
  p.spine += (.38 * coil - .24 * push + .27 * press) * load;
  p.front += 3 * coil + 2 * beat;
  p.rear += 3.4 * press - 2 * push;
  p.tilt = 7 * lie - 5 * beat;
  p.headY = 5 * lie - 3.5 * press;
  p.headX -= 4 * coil;
  p.tail *= .3;
  p.tip *= .54;
  p.earR -= .42 * coil;
  p.earL -= .38 * press;
  p.eyeL *= 1 - pulse(t, .18, .72, 2.77, 3.32);
  p.eyeR *= 1 - pulse(t, .21, .68, 2.79, 3.37);
  p.ParamPressureHL = coil;
  p.ParamPressureFR = press;
  const far = pulse(t, .02, .31, 3.38, 3.8);

  const near = pulse(t, .31, .6, 2.96, 3.38);

  p.ParamStepFL = 29 * far - 19 * lie;
  p.ParamStepFR = 33 * near - 21 * lie;
  p.ParamStepHL = -9 * lie;
  p.ParamStepHR = -4 * lie;
  p.ParamLiftFL = 8 * Math.sin(Math.PI * far) ** 2;
  p.ParamLiftFR = 9 * Math.sin(Math.PI * near) ** 2;
}

/**
 * 睡眠时枕在近侧手腕上，装睡时先动耳尖，单眼偷看后再把头放回去。
 * @param p 当前骨架参数。
 * @param action 睡觉、装睡或翻滚。
 * @param t 当前动作累计秒数。
 * @param stage 成长阶段。
 * @returns {void} 无返回值。
 */
export default function recline(p: Record<string, number>, action: TCatAction, t: number, stage: number): void {
  if (action === "roll") {
    roll(p, t % 4.23, stage);

    return;
  }

  const pretending = action === "pretend";

  const b = t % 4.23;

  const peek = pretending ? pulse(b, 1.22, 1.54, 2.24, 2.56) : 0;

  const listen = pretending ? pulse(b, .93, 1.24, 2.35, 2.88) : 0;

  const settle = ease(t / .83);

  const breath = Math.sin((1.52 - .18 * stage) * t);

  const twitch = pulse(t % 7.4, 3.16, 3.3, 3.34, 3.53);

  p.lie = 1;
  p.resting = settle * (1 - .5 * peek);
  p.breath = .78 * breath;
  p.bob = -.58 * breath;
  p.headY = 8 - 4 * peek;
  p.headX = -7 - 7 * settle;
  p.tilt = 10 + 10 * settle - 13 * peek;
  p.pitch = .48 * settle - .4 * listen;
  p.yaw = -.23 * listen;
  p.earR = -.28 * settle + .59 * listen + .36 * twitch;
  p.earL = -.2 * settle + .12 * listen;
  p.eyeR = .95 * peek;
  p.eyeL = .065 * peek;
  p.gazeX = -.68 * peek;
  p.tail *= .16;
  p.tip = .16 * breath + .27 * listen;
  p.ParamStepFR = stage === 0 ? -22 : -12;
  p.ParamStepFL = stage === 0 ? -10 : 3;
  p.ParamStepHR = 5;
  p.ParamStepHL = 8;
  p.ParamPressureFR = .7 * p.resting;
  p.spine += .29 * settle + .055 * breath;
  p.front += 6 * settle;
}
