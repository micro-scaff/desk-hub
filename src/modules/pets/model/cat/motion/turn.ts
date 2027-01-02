/** 视线先行、前后掌依次换支点的原地转身。 */
import pulse from "./pulse";

/**
 * 把转身分为看向来处、换支撑、回看三个动作，正面交接时眨眼。
 * @param p 本帧关节。
 * @param time 动作内时间，单位为秒。
 * @returns {void} 无返回值。
 */
export default function turn(p: Record<string, number>, time: number): void {
  const t = time % 4.35;

  const pivot = pulse(t, .51, 1.69, 2.57, 3.82);

  const phase = pivot + .041 * Math.sin(2 * Math.PI * pivot);

  const glance = pulse(t, .02, .29, .87, 1.13) + pulse(t, 2.06, 2.36, 2.95, 3.24);

  const follow = pulse(t, .15, .46, .85, 1.11) + pulse(t, 2.2, 2.53, 2.94, 3.2);

  const shift = Math.sin(Math.PI * phase);

  const cross = t > 2.15 ? 1 - phase : phase;

  const blink = shift ** 18;

  const twist = Math.sin(2 * Math.PI * cross);

  const counter = pulse(t, .51, .88, 1.03, 1.54) + pulse(t, 2.57, 2.91, 3.1, 3.61);

  p.turn = phase;
  p.walk = .51 * shift;
  p.tilt = -6 * follow - 5 * shift;
  p.yaw = -.84 * follow;
  p.gazeX = -.92 * glance;
  p.gazeY = -.27 * glance;
  p.eyeL *= 1 - blink;
  p.eyeR *= 1 - blink;
  p.bob += 3.5 * shift + 2 * twist ** 2;
  p.front += 2 * twist;
  p.rear -= 1.6 * twist;
  p.balance = .5 * twist;
  p.tail = .39 * follow - .54 * twist;
  p.tip = .69 * counter - .27 * twist;
  p.ParamStepFR = -4 * (1 - shift);
  p.ParamStepFL = 4 * (1 - shift);
  p.ParamStepHR = -2 * (1 - shift);
  p.ParamStepHL = 2 * (1 - shift);
  p.ParamLiftFR = 17 * pulse(cross, 0, .17, .28, .51);
  p.ParamLiftFL = 19 * pulse(cross, .41, .58, .65, .82);
  p.ParamLiftHR = 12 * pulse(cross, .19, .34, .38, .63);
  p.ParamLiftHL = 13 * pulse(cross, .59, .77, .84, .99);
  p.ParamDriveFR = -.6 * twist;
  p.ParamDriveFL = .52 * twist;
  p.ParamDriveHR = .38 * twist;
  p.ParamDriveHL = -.34 * twist;
}
