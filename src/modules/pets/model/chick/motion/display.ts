/** 雏鸡试探地面、抖动绒羽、扑翅求抱以及用喙清理羽尖。 */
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

  const t = time % 3.27;

  const curious = pulse(t, .08, .29, 1.42, 1.89);

  const lean = pulse(t, .18, .56, 1.68, 2.36);

  const tremble = Math.sin(16 * time);

  const tilt = Math.sin(5.76 * time);

  switch (action) {
    case "look":
    case "turn":
    case "idle":
    case undefined: {
      const side = action === "turn" ? -1 : (action === "look" ? 1 : .42);

      const peep = pulse(time % 5.36, 3.69, 3.89, 4.26, 4.72);

      return {
        ParamAngleX: .91 * side * lean,
        ParamEyeBallX: side * curious,
        ParamEyeBallY: .44 * lean,
        ParamAngleZ: side * 17 * lean,
        ParamHeadX: 13 * side * lean,
        ParamPitch: 4 * side * lean,
        ParamPlume: .61 * curious + .31 * tremble,
        ParamWing: 5 + 13 * peep * (1 + tremble),
        ParamMouthOpenY: peep * (.54 + .42 * tremble)
      };
    }
    case "tail": {
      return {
        ParamTail: tremble,
        ParamAngleZ: 6 * tilt,
        ParamShift: 3 * tremble,
        ParamPitch: 3 * tilt,
        ParamPlume: .76 * tilt
      };
    }
    case "sit":
    case "rise": {
      const rest = action === "sit" ? ease((time - .13) / .72) : 1 - ease(time / .57);

      const push = Math.sin(Math.PI * rest);

      return {
        ParamRest: rest,
        ParamBob: 3 * push,
        ParamHeadY: 23 * rest + 5 * push,
        ParamAngleZ: -4 * rest,
        ParamWing: 19 * push - 9 * rest,
        ParamTail: -push
      };
    }
    case "meow":
    case "yawn": {
      const trill = action === "meow";

      const open = trill ? (.54 + .45 * tremble) * lean : pulse(t, .27, 1.01, 1.62, 2.29);

      return {
        ParamHeadY: -7 * open,
        ParamAngleY: -.64 * open,
        ParamMouthOpenY: open,
        ParamWing: (trill ? 21 : 14) * open,
        ParamPlume: .79 * open,
        ParamEyeLOpen: 1 - (trill ? .32 : 1) * open,
        ParamEyeROpen: 1 - (trill ? .32 : 1) * open
      };
    }
    case "carry":
    case "struggle": {
      const fight = action === "struggle" ? 1 : .12;

      const kick = Math.sin(16 * time - .74) * fight;

      return {
        ParamJump: -12 - 2 * tilt,
        ParamWing: 11 + 24 * (1 + tremble) * fight,
        ParamFan: 8 * tilt,
        ParamPlume: .76 * kick,
        ParamStepL: 12 * kick,
        ParamStepR: -12 * kick,
        ParamLiftL: 6 + 5 * kick,
        ParamLiftR: 6 - 5 * kick,
        ParamAngleZ: 4 * tilt,
        ParamHeadY: 8 + 4 * kick
      };
    }
    case "lick":
    case "wash":
    case "scratch": {
      const side = action === "scratch" ? 1 : -1;

      const wipe = action === "wash";

      const touch = (wipe ? tilt : tremble) * lean;

      return {
        ParamAngleX: side * .9 * lean,
        ParamAngleY: .91 * lean,
        ParamHeadX: side * (wipe ? 13 : 24) * lean,
        ParamHeadY: 36 * lean + 4 * touch,
        ParamAngleZ: -side * 15 * lean + 5 * touch,
        ParamWing: -8 * lean,
        ParamFan: -side * 16 * lean,
        ParamMouthOpenY: .48 * lean + .42 * touch,
        ParamEyeLOpen: 1 - curious,
        ParamEyeROpen: 1 - curious
      };
    }
    case "roll": {
      return {
        ParamRest: .72 * lean,
        ParamHeadY: 28 * lean,
        ParamHeadX: 11 * lean,
        ParamAngleZ: 23 * lean,
        ParamPitch: 9 * lean,
        ParamWing: 19 * lean + 4 * tilt,
        ParamFan: -12 * lean
      };
    }
    case "cuddle": {
      const hop = pulse(t, .24, .39, .44, .63) + pulse(t, .72, .89, .94, 1.14);

      return {
        ParamJump: -(10 - stage) * hop,
        ParamHeadX: 6 * tilt,
        ParamAngleZ: 11 * tilt,
        ParamWing: 9 + 26 * hop,
        ParamSmile: 1,
        ParamMouthOpenY: .36 + .49 * hop
      };
    }
    default: {
      return {};
    }
  }
}
