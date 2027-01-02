/** 待机、慢眨眼、探看、呼吸和尾巴展示的重心与表情。 */
import type TCatAction from "../TCatAction";
import profiles from "../stages/profiles";
import pulse from "./pulse";
import restingStance from "./restingStance";

type TFrame = Record<string, number>;

/**
 * 视线先锁定两侧的目标，耳朵和颈部随后转动，躯干只承担小幅的换重心。
 * @param p 当前姿态。
 * @param t 动作时间，单位为秒。
 * @param curiosity 年龄对应的好奇程度。
 * @param look 是否主动展示转头。
 * @returns {void} 无返回值。
 */
function glance(p: TFrame, t: number, curiosity: number, look: boolean): void {
  const b = (look ? 1.34 * t : t) % 6.75;

  const eyes = pulse(b, .19, .48, 1.82, 2.25) - .92 * pulse(b, 3.15, 3.43, 4.62, 5.09);

  const head = pulse(b, .56, 1.11, 1.86, 2.56) - .86 * pulse(b, 3.31, 3.88, 4.83, 5.46);

  const lean = pulse(b, .74, 1.39, 1.92, 2.7) - .82 * pulse(b, 3.58, 4.21, 4.95, 5.82);

  const amount = Math.min(1, curiosity * (look ? .91 : .48));

  const target = head * amount;

  const shift = lean * amount;

  p.gazeX = eyes * (look ? 1 : .61);
  p.gazeY = -.54 * eyes + .13 * target;
  p.yaw = target;
  p.pitch -= .28 * target;
  p.earL += .39 * eyes - .13 * target;
  p.earR -= .26 * eyes;
  p.shift += 2.7 * shift;
  p.front -= 1.5 * shift;
  p.balance += .41 * shift;
  p.ParamPressureFR = p.ParamLiftFR ? 0 : Math.max(0, p.ParamPressureFR + .12 * shift);
  p.ParamPressureFL = p.ParamLiftFL ? 0 : Math.max(0, p.ParamPressureFL - .1 * shift);
}

/**
 * 头颈伴随慢眨眼轻点，快速补眨时只收眼睑，避免整张脸跟着抖动。
 * @param p 当前姿态。
 * @param t 动作时间，单位为秒。
 * @param stage 当前成长阶段。
 * @returns {void} 无返回值。
 */
function blink(p: TFrame, t: number, stage: number): void {
  const b = t % 3.62;

  const hold = .81 + stage * .11;

  const close = pulse(b, .25, .54, hold, hold + .48);

  const second = pulse(b, 2.21, 2.34, 2.42, 2.64);

  const nod = pulse(b, .21, .7, hold + .06, hold + .78);

  p.eyeL = 1 - close - second;
  p.eyeR = 1 - close ** .93 - second;
  p.pitch += .24 * nod;
  p.headY += 2.1 * nod;
  p.tilt -= 2.3 * nod;
  p.earR -= .19 * nod;
  p.earL += .15 * nod;
  p.blush = .45 * close;
}

/**
 * 自然待机按年龄组合动作，单独试播时暂时让出与主题冲突的关节。
 * @param p 当前骨架参数。
 * @param action 当前动作。
 * @param stage 当前成长阶段。
 * @param t 本动作经过的秒数。
 * @returns {void} 无返回值。
 */
export default function idle(p: TFrame, action: TCatAction, stage: number, t: number): void {
  restingStance(p, action, stage, t);

  const {
    curiosity
  } = profiles[stage];

  switch (action) {
    case "blink": {
      blink(p, t, stage);

      break;
    }
    case "tail": {
      const phase = (2.84 - stage * .23) * t + .38 * Math.sin(1.27 * t);

      const sweep = .58 + .39 * Math.cos(.84 * t) ** 2;

      p.tail = sweep * Math.sin(phase);
      p.tip = .76 * Math.sin(phase - .71) + .18 * Math.sin(2 * phase - 1.2);
      p.balance = -.31 * p.tail;
      p.shift -= 2.3 * p.tail;
      p.tilt -= 1.8 * p.tip;
      p.gazeX = -.34 * p.tip;
      p.earR += .18 * p.tail;

      break;
    }
    case "breathe": {

      // 肋骨展开时肩胸上升、腰部轻伸，爪尖保持接地。
      p.front -= 1.65 * p.breath;
      p.rear += .46 * p.breath;
      p.spine = .18 * p.breath;
      p.headY -= .95 * p.breath;
      p.pitch -= .098 * p.breath;
      p.tail *= .44;
      p.tip *= .48;

      break;
    }
    default: {
      glance(p, t, curiosity, action === "look");
    }
  }
}
