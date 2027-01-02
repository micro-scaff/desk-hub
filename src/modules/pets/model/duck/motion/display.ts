/** 小鸭抖尾、回望、探喙理羽和脚蹼划水的不同重心轨迹。 */
import type IAvatarProps from "../../../types/avatar/IAvatarProps";
import ease from "../../../utils/math/ease";
import pulse from "../../../utils/math/pulse";

/**
 * 将动作分为预备、发力、停留和回落，眼神与重心先于末端移动。
 * @param input 当前试播动作与成长阶段。
 * @param time 动作内时间，单位为秒。
 * @returns 要覆盖在基础呼吸上的局部关节值。
 */
export default function display(input: IAvatarProps, time: number): Record<string, number> {
  const {
    action, stage
  } = input;

  const t = time % 3.86;

  const look = pulse(t, .15, .42, 1.98, 2.47);

  const follow = pulse(t, .37, .87, 2.21, 3.08);

  const rock = Math.sin(4.6 * time);

  switch (action) {
    case "turn":
    case "look":
    case "idle":
    case undefined: {
      const glance = action === "turn" ? -1 : (action === "look" ? 1 : .57);

      const flap = action && action !== "idle" ? 0 : pulse(time % 7.86, 4.16, 4.63, 4.78, 5.26);

      return {
        ParamEyeBallX: glance * look,
        ParamAngleX: .92 * follow * glance,
        ParamAngleZ: 14 * follow * glance + 2 * rock,
        ParamHeadX: 10 * follow * glance,
        ParamPitch: 3 * follow * glance,
        ParamMouthOpenY: flap * (.55 + .42 * Math.sin(17 * time)),
        ParamWing: 4 + 19 * flap * (1 + Math.cos(19 * time)),
        ParamFan: -6 * glance * follow
      };
    }
    case "tail": {
      const fan = Math.sin((10 - stage) * time);

      return {
        ParamTail: fan,
        ParamShift: 4 * fan,
        ParamWing: 9 - 5 * rock,
        ParamFan: 7 * fan,
        ParamPitch: 4 * rock,
        ParamHeadX: -5 * fan
      };
    }
    case "sit":
    case "rise": {
      const settle = action === "sit" ? ease((time - .18) / .87) : 1 - ease((time - .14) / .76);

      const brace = Math.sin(Math.PI * settle);

      return {
        ParamRest: settle,
        ParamHeadY: 27 * settle + 4 * brace,
        ParamPitch: 4 * brace,
        ParamWing: -11 * settle + 14 * brace,
        ParamHeadX: 8 * brace,
        ParamTail: .8 * brace
      };
    }
    case "yawn":
    case "meow": {
      const call = action === "meow";

      const quack = pulse(t, .1, .39, .56, .76) + pulse(t, .86, 1.17, 1.43, 1.77);

      const open = call ? quack : follow;

      return {
        ParamHeadY: -(call ? 5 : 11) * open,
        ParamMouthOpenY: .98 * open,
        ParamAngleY: -.61 * open,
        ParamEyeLOpen: 1 - (call ? .35 : 1) * open,
        ParamEyeROpen: 1 - (call ? .35 : 1) * open,
        ParamWing: 17 * open,
        ParamPlume: .8 * open
      };
    }
    case "carry":
    case "struggle": {
      const kick = action === "carry" ? .23 : 1;

      const foot = kick * Math.sin(10 * time);

      const wing = kick * Math.sin(10 * time - .76);

      return {
        ParamJump: -14 - 2 * rock,
        ParamStepL: 11 * foot,
        ParamStepR: -11 * foot,
        ParamLiftL: 5 + 5 * wing,
        ParamLiftR: 5 - 5 * wing,
        ParamTiltL: 21 * foot,
        ParamTiltR: -21 * foot,
        ParamWing: 14 + 18 * wing,
        ParamHeadY: 6 + 3 * rock,
        ParamAngleZ: -6 * foot
      };
    }
    case "lick":
    case "wash":
    case "scratch": {
      const wipe = action === "wash";

      const side = action === "scratch" ? 1 : -1;

      const brush = Math.sin((wipe ? 6 : 11) * time);

      return {
        ParamHeadX: side * (wipe ? 11 : 23) * follow,
        ParamHeadY: (44 + 5 * brush) * follow,
        ParamAngleX: side * .73 * follow,
        ParamAngleY: .81 * follow,
        ParamAngleZ: -side * (wipe ? 7 : 18) * follow,
        ParamMouthOpenY: (.46 + .42 * brush) * follow,
        ParamWing: -7 * follow,
        ParamFan: -17 * side * follow,
        ParamEyeLOpen: 1 - look,
        ParamEyeROpen: 1 - look
      };
    }
    case "roll": {
      return {
        ParamRest: .75 * follow,
        ParamAngleZ: -22 * follow,
        ParamHeadY: 34 * follow,
        ParamHeadX: -15 * follow,
        ParamPitch: -11 * follow,
        ParamWing: 25 * follow,
        ParamFan: 12 * follow
      };
    }
    case "cuddle": {
      return {
        ParamAngleZ: 9 * rock,
        ParamBlush: 1,
        ParamSmile: 1,
        ParamMouthOpenY: .58 + .32 * rock,
        ParamHeadY: 7 + 4 * rock,
        ParamWing: 18 + 11 * rock,
        ParamFan: -4 * rock
      };
    }
    default: {
      return {};
    }
  }
}
