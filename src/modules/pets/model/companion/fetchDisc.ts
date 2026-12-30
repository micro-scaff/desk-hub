import poseFrame from "@/shared/avatar/poseFrame";

/**
 * 小狗先盯住飞盘，后足起跳衔住边缘，落地后左右甩头再松口。
 * @param time 玩耍经过的秒数。
 * @returns 身体蓄力、嘴部开合和飞盘相对距离。
 */
export default function fetchDisc(time: number): Record<string, number> {
  const t = time % 2;

  const m = poseFrame("play", Math.min(t, .99));

  const flight = Math.max(0, Math.min(1, Math.max((.42 - t) / .42, (t - 1.43) / .57)));

  const away = flight * flight * (3 - 2 * flight);

  const shake = Math.sin(14 * (t - .76)) * Math.sin(Math.PI * Math.min(1, Math.max(0, (t - .76) / .68))) ** 2;

  const jump = m.hop;

  return {
    ParamPlay: 1,
    ParamJump: -21 * jump,
    ParamBob: 10 * m.crouch,
    ParamAngleX: .65 * away + .45 * shake,
    ParamAngleZ: 14 * shake - 5 * jump,
    ParamAngleY: .3 * away - .4 * jump,
    ParamHeadScale: .93,
    ParamHeadX: 14 * jump + 9 * shake,
    ParamHeadY: 10 * m.crouch + 7 * (1 - away),
    ParamEyeBallX: away,
    ParamEyeBallY: away - .47 * jump,
    ParamEyeLOpen: 1 - .6 * Math.abs(shake),
    ParamEyeROpen: 1 - .6 * Math.abs(shake),
    ParamMouthOpenY: .66 + .32 * jump,
    ParamTongue: .36 * away,
    ParamTail: .81 * Math.sin(time * Math.PI * 5),
    ParamTailTip: .49 * Math.sin(time * Math.PI * 5 - .76),
    ParamTiltFL: -29 * jump,
    ParamTiltFR: 32 * jump,
    ParamStepFR: 22 * jump,
    ParamStepFL: -12 * jump,
    ParamLiftFL: 18 * jump,
    ParamLiftFR: 21 * jump,
    ParamLiftHL: 7 * jump,
    ParamLiftHR: 6 * jump,
    ParamEarL: -.82 * jump + .39 * shake,
    ParamEarR: -.71 * jump - .47 * shake,
    ParamBallX: away,
    ParamBallY: 4 * away * (1 - away),
    ParamSmile: .9
  };
}
