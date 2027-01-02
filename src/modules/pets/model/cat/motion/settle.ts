/** 坐下和起身的换脚与重心转移，足端移动只发生在抬脚时。 */
import ease from "../../../utils/math/ease";
import type TCatAction from "../TCatAction";
import pulse from "./pulse";

/**
 * 先卸掉单侧后腿的重量，再交替收脚。起身时由前掌撑起肩胛，后掌分步向后落地。
 * @param p 动作控制量。
 * @param action 坐下或起身。
 * @param t 动作秒数，已按年龄节奏换算。
 * @param stage 当前年龄，幼猫落座更轻快。
 * @returns {void} 无返回值。
 */
export default function settle(p: Record<string, number>, action: TCatAction, t: number, stage: number): void {
  const b = t % 7;

  const rising = (action === "rise") !== (b >= 5.15);

  const phase = b >= 5.15 ? b - 5.15 : b;

  const power = stage === 0 ? 1.15 : (stage === 1 ? 1 : .85);

  const pelvis = ease(rising ? (phase - .23) / .81 : (phase - .34) / .93);

  const lean = pulse(phase, 0, .33, .52, 1.19);

  const land = pulse(phase, .98, 1.27, 1.29, 1.62);

  const lead = ease((phase - .14) / .53);

  const trail = ease((phase - .7) / .47);

  p.sit = rising ? 1 - pelvis : pelvis;
  p.shift += (rising ? 7 : 3) * lean;
  p.spine += .28 * lean - .16 * land;
  p.headX += 5 * lean;
  p.headY += (rising ? 6 : 3) * lean + 2 * land;
  p.front += 4 * lean - 1.8 * land;
  p.rear += (rising ? -2 : 3.5) * land * power;
  p.pitch += .36 * lean;
  p.tail += .26 * Math.sin(Math.PI * pelvis);
  p.tip -= .28 * pulse(phase, .46, .98, 1.15, 1.63);
  p.ParamStepFR = p.sit;
  p.ParamStepFL = p.sit;
  p.ParamPressureFR = .82 * lean + .18 * land;
  p.ParamPressureFL = .67 * lean + .27 * land;
  p.ParamStepHR = 31 * ((rising ? 1 - lead : trail) - p.sit);
  p.ParamStepHL = 31 * ((rising ? 1 - trail : lead) - p.sit);
  p.ParamLiftHR = 8 * power * Math.sin(Math.PI * (rising ? lead : trail)) ** 2;
  p.ParamLiftHL = 7 * power * Math.sin(Math.PI * (rising ? trail : lead)) ** 2;
  p.ParamPressureHL = .07 * p.ParamLiftHR;
  p.ParamPressureHR = .07 * p.ParamLiftHL;
  p.balance = .06 * (p.ParamLiftHL - p.ParamLiftHR);
  p.tilt += 3 * p.balance;
}
