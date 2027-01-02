/** 抚摸时向下卸力，蹭手时主动迎头，撒娇时把重心移到支撑脚。 */
import type TCatAction from "../TCatAction";
import pulse from "./pulse";
import suspend from "./suspend";

/**
 * 先坐稳再向前招手，近掌缓慢收回，目光随第二次抬爪上移。
 * @param p 骨架参数。
 * @param b 播放周期内的时间，单位为秒。
 * @param stage 成长阶段。
 * @returns {void} 无返回值。
 */
function cuddle(p: Record<string, number>, b: number, stage: number): void {
  const lean = pulse(b, 0, .28, 1.87, 2.34);

  const first = pulse(b, .1, .43, .59, .94);

  const second = pulse(b, 1.02, 1.44, 1.67, 2.06);

  const beg = first + second;

  const bend = pulse(b, .33, .56, .64, .89) + pulse(b, 1.37, 1.57, 1.73, 2.03);

  p.sit = 1;
  p.shift = -3 * lean;
  p.front = -3 * beg;
  p.balance = .44 * lean;
  p.spine = .19 * lean;
  p.ParamPressureFL = .28 + .68 * lean;
  p.ParamPressureFR = .26 * (1 - lean);
  p.ParamStepFR = 3 * beg - 9 * bend;
  p.ParamLiftFR = (stage === 0 ? 30 : 41) * (first + .91 * second);
  p.ParamTiltFR = 27 * beg + 17 * bend;
  p.ParamDriveFR = .41 * beg;
  p.tilt += 9 * first - 11 * second;
  p.yaw = .31 * first - .37 * second;
  p.headY += 3 * lean - 5 * beg;
  p.pitch -= .47 * beg;
  p.gazeY = -.71 * lean;
  p.eyeL *= 1 - .61 * bend;
  p.eyeR *= 1 - .68 * bend;
  p.blush = .56 * lean + .37 * beg;
  p.mouth = .48 * first + .67 * second;
  p.tongue = .16 * bend;
  p.earL += .21 * first - .12 * second;
  p.earR += .17 * second;
  p.tip += .37 * first - .28 * second;
}

/**
 * 分开计算触碰、顺毛和回正。头皮下沉后肩背再卸力，侧蹭时四足保持着地。
 * @param p 本帧骨架参数。
 * @param action 互动动作。
 * @param t 动作内时间，单位为秒。
 * @param preview 是否单独试看动作。
 * @param stage 成长阶段，默认成长期。
 * @returns {void} 无返回值。
 */
export default function contact(p: Record<string, number>, action: TCatAction, t: number, preview: boolean, stage = 1): void {
  if (action === "carry" || action === "struggle") {
    suspend(p, action, t, preview, stage);

    return;
  }

  const b = t % 2.6;

  if (action === "cuddle") {
    cuddle(p, b, stage);

    return;
  }

  const first = pulse(b, 0, .32, .48, .89);

  const second = pulse(b, .81, 1.32, 1.5, 2.22);

  const press = first + second;

  const stroke = pulse(b, .06, .48, .59, .99) + pulse(b, .98, 1.46, 1.57, 2.31);

  const rub = pulse(b, 0, .39, .52, .96) - pulse(b, .7, 1.26, 1.6, 2.37);

  const close = pulse(b, .02, .23, .57, .95) + pulse(b, .93, 1.28, 1.61, 2.29);

  const size = stage === 0 ? .84 : 1;

  p.blush = .29 + .62 * press;
  p.eyeL *= 1 - .98 * close;
  p.eyeR *= 1 - close;
  p.earL += .34 * stroke + .14 * rub;
  p.earR -= .32 * stroke - .11 * rub;
  p.ParamPressureFR = .47 * stroke;
  p.ParamPressureFL = .36 * stroke;
  p.ParamStepFL = 4;
  p.ParamStepHL = 4;
  p.tip += .3 * rub;

  if (action === "pet") {
    p.headY += 7 * size * press;
    p.bob += 3 * stroke;
    p.front = 4 * stroke;
    p.pitch += .32 * press;
    p.spine = .28 * stroke;
    p.tilt += 5 * rub;
    p.tail += .26 * stroke;
  } else {
    p.shift = 4 * rub;
    p.headX += 8 * size * rub;
    p.tilt += 13 * rub;
    p.headY += 2 * stroke - 6 * press;
    p.yaw = .62 * rub;
    p.pitch -= .43 * press;
    p.gazeX = .51 * rub;
    p.front = -3 * stroke;
    p.balance = .35 * rub;
    p.tail -= .42 * rub;
  }
}
