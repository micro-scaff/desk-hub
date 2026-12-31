import type IAvatarProps from "@/modules/pets/contracts/IAvatarProps";
import poseFrame from "@/shared/avatar/poseFrame";

import type TPetDefinition from "../../species/TPetDefinition";
import stride from "./stride";

/**
 * 兔子衔住草圈偏头甩出，仓鼠登轮快跑，豚鼠扭身越过雏菊，龙猫左右蹭浴沙。
 * @param input 当前物种。
 * @param time 玩耍秒数。
 * @param motion 玩耍模板与跑轮使用的步态配置。
 * @returns 角色关节、道具和朝向参数。
 */
export default function play(input: IAvatarProps, time: number, motion: TPetDefinition<"small">["motion"]): Record<string, number> {
  const m = poseFrame("play", time);

  const angle = time * Math.PI * 2;

  if (motion.play === "hamster") {
    const gait = stride({
      ...input,
      gait: undefined
    }, time, motion);

    return {
      ...gait,
      ParamPlay: 1,
      ParamHeadY: gait.ParamHeadY + 10,
      ParamAngleX: .96,
      ParamBallX: time / motion.period * (256 * .6 * motion.stride / 121) * 180 / Math.PI,
      ParamEyeLOpen: m.open,
      ParamEyeROpen: m.open,
      ParamEyeBallY: .36,
      ParamPuff: .41 + .12 * Math.cos(angle * 3.1),
      ParamSmile: .74,
      ParamMouthOpenY: .38 + .18 * Math.sin(angle * 4.4)
    };
  }

  if (motion.play === "guinea-pig") {
    const t = time % 1;

    const hop = Math.max(0, 1 - ((t - .44) / .265) ** 2);

    const turn = .5 - .5 * Math.cos(Math.PI * Math.min(1, Math.max(0, (t - .274) / .332)));

    const side = time % 2 < 1 ? 1 : -1;

    return {
      ParamPlay: 1,
      ParamJump: -68 * hop,
      ParamAcross: 49 * side * (2 * turn - 1),
      ParamBob: 6 * m.crouch,
      ParamPitch: 9 * hop * side,
      ParamAngleX: side * .58 * (1 - 2 * turn),
      ParamAngleY: .4 - .59 * hop,
      ParamAngleZ: 12 * hop * side,
      ParamHeadY: 6 * m.crouch - 7 * hop,
      ParamEarL: .92 * hop,
      ParamEarR: .49 * hop,
      ParamStepHL: -10 * hop,
      ParamStepHR: 10 * hop,
      ParamLiftFL: 13 * hop,
      ParamLiftFR: 20 * hop,
      ParamTiltFL: -17 * hop,
      ParamTiltFR: 23 * hop,
      ParamEyeBallX: side * .92 * (1 - 2 * turn),
      ParamEyeBallY: .94,
      ParamSmile: .92,
      ParamMouthOpenY: .75 * hop
    };
  }

  if (motion.play === "chinchilla") {
    const sway = Math.sin(angle);

    const shake = Math.sin(angle * 4);

    const puff = sway ** 2;

    const open = Math.max(0, 1 - 2.8 * puff);

    return {
      ParamPlay: 1,
      ParamBallX: time * 1.75,
      ParamRock: 9 * sway,
      ParamBob: 8 * puff,
      ParamPitch: 5 * sway,
      ParamAngleX: -.4 * sway,
      ParamAngleY: .16 + .45 * puff,
      ParamAngleZ: 13 * sway + 2 * shake,
      ParamHeadX: 9 * sway,
      ParamHeadY: 19 * puff + 2 * shake,
      ParamTail: -.56 * sway,
      ParamTailTip: .53 * Math.cos(angle),
      ParamEarL: .38 * puff + .23 * shake,
      ParamEarR: .42 * puff - .24 * shake,
      ParamEyeLOpen: open,
      ParamEyeROpen: open,
      ParamPuff: .37 * puff,
      ParamSmile: .92,
      ParamStepFL: -10 * shake,
      ParamStepFR: 10 * shake,
      ParamLiftFL: -11 * puff,
      ParamLiftFR: -11 * puff
    };
  }

  const phase = Math.max(0, Math.min(1, (time % 1.6 - .42) / .84));

  const toss = 4 * phase * (1 - phase);

  const away = Math.min(1, toss * 1.86);

  const dip = Math.sin(angle / 1.6) ** 2;

  return {
    ParamPlay: 1,
    ParamBallX: away * away * (3 - 2 * away),
    ParamBallY: 72 * toss ** 2.45 - 38 * away * (1 - away),
    ParamTwirl: phase,
    ParamAngleX: .34 + .48 * toss,
    ParamAngleY: .42 - .88 * toss,
    ParamAngleZ: 7 * dip - 13 * toss,
    ParamHeadY: 8 * dip - 11 * toss,
    ParamEyeBallX: .77 * away,
    ParamEyeBallY: .69 - 1.25 * toss,
    ParamEarL: .32 * dip + .2 * toss,
    ParamEarR: -.19 * dip + .29 * toss,
    ParamSmile: .81,
    ParamMouthOpenY: .22 + .28 * toss,
    ParamLiftFR: 17 * toss,
    ParamStepFR: 14 * toss
  };
}
