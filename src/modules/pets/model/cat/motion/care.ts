/** 处理进食、扑球和梳洗时口鼻、脚掌与目标的接触。 */
import type TCatAction from "../TCatAction";
import eat from "./eat";
import pounce from "./pounce";
import pulse from "./pulse";

/**
 * 用关节的接触权重控制爪子靠近嘴、眉骨和耳根的时刻。
 * @param p 本帧骨架参数。
 * @param action 选中的动作。
 * @param t 经过的秒数。
 * @param stage 成长阶段，幼年期口鼻到前掌的距离较短。
 * @returns {void} 无返回值。
 */
export default function care(p: Record<string, number>, action: TCatAction, t: number, stage: number): void {
  if (action === "feed") {
    eat(p, t, stage);
  } else if (action === "pounce") {
    pounce(p, t, stage);
  } else {
    const b = t % 4.2;

    const lift = pulse(b, .45, 1.16, 2.72, 3.54);

    const brace = pulse(b, .16, .57, 3.17, 3.8);

    const close = pulse(b, .63, 1.11, 2.88, 3.44);

    const look = pulse(b, .12, .54, 2.94, 3.61);

    // 眼神先找到接触点，肩胛换重之后才离地，收爪后再睁眼。
    p.sit = 1;
    p.gazeX = -.39 * look;
    p.gazeY = .73 * look;
    p.eyeL *= 1 - .95 * close;
    p.eyeR *= 1 - close;
    p.headX -= 6 * lift;
    p.headY += 11 * lift;
    p.balance = -.42 * brace;
    p.ParamPressureFL = .68 * brace;
    p.ParamPressureHL = .46 * brace;
    p.tail *= 1 - .49 * brace;
    p.tip += .24 * Math.sin(4.6 * b) * brace;

    if (action === "scratch") {
      const whisk = pulse(b, 1.06, 1.29, 2.39, 2.72);

      const beat = (.5 + .5 * Math.cos(20 * b - .8 * Math.sin(7 * b))) * whisk;

      p.scratch = lift * (1 - .104 * beat);
      p.ParamPressureFR = .55 * brace;
      p.earR -= .56 * whisk - .39 * beat;
      p.tilt -= 13 * lift + 2.5 * beat;
      p.headX -= (stage === 0 ? 6 : 11) * lift;
      p.headY += 9 * lift + 2 * beat;
      p.shift += 3.2 * brace;
      p.rear -= 2.7 * lift;
    } else {
      const washing = action === "wash";

      const first = pulse(b, 1.09, 1.3, 1.36, 1.55);

      const second = pulse(b, 1.67, 1.89, 1.95, 2.17);

      const last = pulse(b, 2.28, 2.46, 2.52, 2.72);

      const lick = washing ? first : first + second + .87 * last;

      const wipe = washing ? pulse(b, 1.52, 2, 2.07, 2.63) : 0;

      const paw = (stage === 0 ? .59 : .62) + .01 * lick;

      p.paw = lift * (paw + (1 - paw) * wipe);
      p.tilt += 8 * lift - 17 * wipe;
      p.headY += 4 * lick + 4 * wipe;
      p.yaw -= .15 * wipe;
      p.pitch += .68 * (lift - wipe);
      p.mouth = .49 * lick;
      p.tongue = lick;
      p.earR -= .26 * wipe;
      p.front += 2 * brace;
      p.ParamPressureHR = .45 * brace;
    }

    const land = pulse(b, 3.27, 3.55, 3.58, 3.83);

    p.bob += 2.1 * land;
    p.headY += 2.4 * land;
  }
}
