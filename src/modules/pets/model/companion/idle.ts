/** 狗狗的待机视线与侧耳联动。 */
import poseFrame from "@/shared/avatar/poseFrame";

/**
 * 将视线、转头、耳朵和表情错开，双宠同屏时各自保持物种的待机节奏。
 * @param time 当前待机秒数。
 * @param ambient 呼吸、摇尾和自然吐舌的基础姿态。
 * @returns 当前待机姿态。
 */
export default function idle(time: number, ambient: Record<string, number>): Record<string, number> {
  const clock = time * 0.84;

  const m = poseFrame("idle", clock);

  const turn = poseFrame("idle", Math.max(0, clock - 0.16)).gaze;

  // 小狗侧耳听时暂时收舌。
  const listen = Math.max(0, turn);

  return {
    ...ambient,
    ParamEyeLOpen: m.open,
    ParamEyeROpen: poseFrame("idle", clock + 0.026).open,
    ParamEyeBallX: m.gaze,
    ParamEyeBallY: -0.28 * m.gaze,
    ParamAngleX: turn * 0.68,
    ParamAngleY: ambient.ParamBreath * 0.15 - 0.16 * listen,
    ParamHeadX: turn * 4,
    ParamHeadY: -ambient.ParamBreath * 1.8 - 2 * listen,
    ParamAngleZ: turn * 4 + ambient.ParamBreath * 2 + 6 * listen,
    ParamEarL: m.ear * 6 - 0.3 * listen,
    ParamEarR: 0.7 * Math.sin(time * 23) * Math.max(0, 1 - Math.abs(time % 7 - 5.85) * 4) + 0.28 * listen,
    ParamSmile: 0,
    ParamMouthOpenY: ambient.ParamMouthOpenY * (1 - listen),
    ParamTongue: ambient.ParamTongue * (1 - listen) ** 2
  };
}
