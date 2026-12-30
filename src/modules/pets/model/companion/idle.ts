import poseFrame from "@/shared/avatar/poseFrame";

/**
 * 将视线、转头、耳朵和表情错开，双宠同屏时各自保持物种的待机节奏。
 * @param dog 是否为小狗。
 * @param time 当前待机秒数。
 * @param ambient 呼吸、摇尾和自然吐舌的基础姿态。
 * @returns 当前待机姿态。
 */
export default function idle(dog: boolean, time: number, ambient: Record<string, number>): Record<string, number> {
  const clock = dog ? time * 0.84 : time;

  const m = poseFrame("idle", clock);

  const turn = poseFrame("idle", Math.max(0, clock - 0.16)).gaze;

  // 小狗侧耳听时暂时收舌，猫咪则在视线回正后缓慢眯眼。
  const listen = dog ? Math.max(0, turn) : 0;

  const squint = dog ? 0 : Math.max(0, 1 - ((time % 9 - 7.21) / 0.43) ** 2) ** 2;

  return {
    ...ambient,
    ParamEyeLOpen: m.open * (1 - squint),
    ParamEyeROpen: poseFrame("idle", clock + 0.026).open * (1 - squint),
    ParamEyeBallX: m.gaze,
    ParamEyeBallY: -0.28 * m.gaze,
    ParamAngleX: turn * 0.68,
    ParamAngleY: ambient.ParamBreath * 0.15 - 0.16 * listen,
    ParamHeadX: turn * 4,
    ParamHeadY: -ambient.ParamBreath * 1.8 - 2 * listen + 2.4 * squint,
    ParamAngleZ: turn * 4 + ambient.ParamBreath * 2 + 6 * listen,
    ParamEarL: m.ear * 6 - 0.3 * listen,
    ParamEarR: 0.7 * Math.sin(time * 23) * Math.max(0, 1 - Math.abs(time % 7 - 5.85) * 4) + 0.28 * listen,
    ParamSmile: 0.52 * squint,
    ParamMouthOpenY: ambient.ParamMouthOpenY * (1 - listen),
    ParamTongue: ambient.ParamTongue * (1 - listen) ** 2
  };
}
