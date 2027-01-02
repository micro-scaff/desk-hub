/** 起步先压后肢再探前掌，刹停先缓冲前胸再把重心收回。 */
import pulse from "./pulse";

/**
 * 在步态上叠加身体惯性。起跑前后掌推地，停步时先撑住前掌，最后收拢后掌。
 * @param p 当前步态的骨架参数。
 * @param t 起停循环内的秒数。
 * @param spring 当前阶段的身体弹性。
 * @returns {void} 无返回值。
 */
export default function launch(p: Record<string, number>, t: number, spring: number): void {
  const load = pulse(t, .02, .31, .36, .68);

  const push = pulse(t, .3, .64, .71, 1.19);

  const brake = pulse(t, 2.9, 3.31, 3.38, 3.77);

  const settle = pulse(t, 3.41, 3.75, 3.8, 4.18);

  const counter = pulse(t, .42, .81, .9, 1.34) - pulse(t, 3.1, 3.55, 3.63, 4.26);

  p.shift += (-4 * load + 6 * push + 5 * brake - 3 * settle) * spring;
  p.front += (2 * load - 3 * push + 6 * brake - 2 * settle) * spring;
  p.rear += (6 * load - 3 * brake + 3 * settle) * spring;
  p.spine += .28 * load - .34 * push + .23 * brake;
  p.headX += 3 * load + 5 * push + 5 * brake - 2 * settle;
  p.headY += 2 * load + 3.2 * brake - 1.6 * settle;
  p.pitch += .27 * load + .4 * brake - .21 * settle;
  p.gazeX += .42 * load + .19 * brake;
  p.earL -= .18 * load + .2 * brake;
  p.earR -= .17 * push;
  p.tail -= .44 * push - .47 * brake;
  p.tip -= .49 * counter;

  // 后掌先迈出，让前掌在其落定后超越。停下时最后收回落后的后掌。
  const first = pulse(t, .31, .53, .62, .73);

  const last = pulse(t, 3.2, 3.34, 3.39, 3.59);

  const swing = pulse(t, .31, .57, .7, .85);

  p.ParamStepHR += 12 * swing;
  p.ParamLiftHR += 20 * first + 6 * last;
  p.ParamTiltHR += 16 * first + 8 * last;
  p.ParamLiftFR += 10 * pulse(t, .5, .68, .77, .92);
  const press = p.ParamPressureHR * (1 - pulse(t, .31, .51, .73, .84));

  p.ParamPressureHR = Math.max(press, .8 * pulse(t, .03, .18, .22, .31), .46 * pulse(t, 3.62, 3.8, 3.87, 4.14));
  p.ParamPressureHL = Math.max(p.ParamPressureHL, load * .65, .61 * settle);
  p.ParamPressureFR = Math.max(p.ParamPressureFR, brake * .73);
  p.ParamPressureFL = Math.max(p.ParamPressureFL, .54 * pulse(t, 3.62, 3.76, 3.81, 4.12));
}
