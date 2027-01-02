/** 狗狗的待机视线与侧耳联动。 */
import ease from "../../../utils/math/ease";
import pulse from "../../../utils/math/pulse";

/**
 * 先向前听脚步声，再回头寻找主人。
 * @param t 犬只自然动作时钟。
 * @returns 正负表示探看方向。
 */
function listenFor(t: number): number {
  return pulse(t % 9, 1.2, 1.44, 2.38, 2.8) - .86 * pulse(t % 9, 5.5, 5.84, 6.37, 6.7);
}

/**
 * 将视线、转头、耳朵和表情错开，双宠同屏时各自保持物种的待机节奏。
 * @param time 当前待机秒数。
 * @param ambient 呼吸、摇尾和自然吐舌的基础姿态。
 * @returns 当前待机姿态。
 */
export default function idle(time: number, ambient: Record<string, number>): Record<string, number> {
  const clock = time * 0.84;

  const glance = listenFor(clock);

  /**
   * 两侧眼睑按各自相位闭合。
   * @param t 当前眼睑时钟。
   * @returns 眼睛开合幅度。
   */
  function blink(t: number): number {
    return ease((Math.abs(t % 4.25 - 3.8) - .025) / .12);
  }

  const turn = listenFor(Math.max(0, clock - .16));

  // 小狗侧耳听时暂时收舌。
  const listen = Math.max(0, turn);

  return {
    ...ambient,
    ParamEyeLOpen: blink(clock),
    ParamEyeROpen: blink(clock + .026),
    ParamEyeBallX: glance,
    ParamEyeBallY: -0.28 * glance,
    ParamAngleX: turn * 0.68,
    ParamAngleY: ambient.ParamBreath * 0.15 - 0.16 * listen,
    ParamHeadX: turn * 4,
    ParamHeadY: -ambient.ParamBreath * 1.8 - 2 * listen,
    ParamAngleZ: turn * 4 + ambient.ParamBreath * 2 + 6 * listen,
    ParamEarL: Math.sin(clock * 24) * .72 * pulse(clock % 6, 2.46, 2.7, 2.7, 2.94) - 0.3 * listen,
    ParamEarR: 0.7 * Math.sin(time * 23) * Math.max(0, 1 - Math.abs(time % 7 - 5.85) * 4) + 0.28 * listen,
    ParamSmile: 0,
    ParamMouthOpenY: ambient.ParamMouthOpenY * (1 - listen),
    ParamTongue: ambient.ParamTongue * (1 - listen) ** 2
  };
}
