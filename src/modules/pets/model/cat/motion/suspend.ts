/** 悬挂时四足随身体摆动，挣扎时前后脚错峰收伸。 */
import type TCatAction from "../TCatAction";
import pulse from "./pulse";

/**
 * 分离大幅摆动和短促蹬腿，两次发力之间让重心和腕部回落。
 * @param p 当前骨架参数。
 * @param action 抱起或挣扎。
 * @param t 动作内时间，单位为秒。
 * @param preview 试播抱起时只演示自然悬垂。
 * @param stage 成长阶段，短腿幼猫的屈伸幅度更小。
 * @returns {void} 无返回值。
 */
export default function suspend(p: Record<string, number>, action: TCatAction, t: number, preview: boolean, stage: number): void {
  const b = t % 3.7;

  const struggle = action === "struggle";

  const first = pulse(b, struggle ? .07 : .74, .97, 1.43, 1.91);

  const second = pulse(b, 2.12, 2.36, 2.67, 3.16);

  const resist = !struggle && preview ? 0 : first + .82 * second;

  const phase = 4 * Math.PI * b / 3.7;

  const swing = Math.sin(phase);

  const recoil = Math.sin(15 * b) * resist;

  p.drag = 1;
  p.shift = 2.6 * swing - 1.8 * recoil;
  p.bob += 2 * swing ** 2 - 4 * resist;
  p.front = -3 + 2 * swing;
  p.rear = 4 - 3 * swing;
  p.spine = .15 + .38 * resist;
  p.balance = -.42 * swing + .28 * recoil;
  p.headX -= 3 * swing;
  p.headY += 3 + 2.5 * recoil;
  p.tilt += 4 * swing + 4 * recoil;
  p.pitch += .25 - .51 * resist;
  p.gazeY = .59 - .63 * resist;
  p.gazeX = -.37 * swing;
  p.earR -= .48 * resist;
  p.earL += .45 * resist;
  p.mouth = .48 * resist * (.67 + .33 * Math.cos(9 * b));
  p.tail = -.43 * swing - .33 * recoil;
  p.tip = -.49 * Math.sin(phase - .76);

  for (const leg of [
    "FR",
    "FL",
    "HR",
    "HL"
  ]) {
    const near = leg[1] === "R";

    const front = leg[0] === "F";

    const side = near ? 1 : -1;

    // 蹬腿时一只屈腕、另一只伸展，后腿的反向摆动略晚于前腿。
    const beat = 15 * b - (front ? 0 : .93);

    const kick = side * (front ? 1 : -1) * Math.sin(beat) * resist;

    const fold = .5 * (resist + kick);

    const weight = stage === 0 ? .78 : 1;

    const drop = front ? (near ? 5 : 11) : (near ? 3 : 8);

    const rest = front ? (near ? -20 : -8) : (near ? -5 : 4);

    const sway = front ? 6 * swing : 7 * Math.sin(phase - .43);

    // 最近的前掌自然垂落，左右摆动由肩头承担，主动屈腕时才改变垂直高度。
    const float = front && near ? 0 : 1.3 * side * swing;

    p[`ParamLift${leg}`] = drop + float + (front ? 23 : 21) * weight * fold;
    p[`ParamStep${leg}`] = rest + sway + 5 * kick;
    p[`ParamTilt${leg}`] = (front ? 28 : 18) + 17 * fold - 6 * swing;
    p[`ParamDrive${leg}`] = .31 * kick;
  }
}
