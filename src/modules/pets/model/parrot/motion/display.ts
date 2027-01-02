/** 鹦鹉的歪头观察、冠羽鸣唱、单脚栖息与翅间理羽。 */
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

  const t = time % 4.25;

  const lean = pulse(t, .23, .88, 2.14, 3.15);

  const look = pulse(t, .1, .38, 2.18, 2.84);

  const swing = Math.sin(4.45 * time);

  switch (action) {
    case "look":
    case "turn":
    case "idle":
    case undefined: {
      const reverse = action === "turn";

      const strength = reverse ? -1 : (action === "look" ? 1 : .49);

      return {
        ParamAngleZ: (18 - 2 * stage) * lean * strength + 1.7 * swing,
        ParamAngleX: .91 * lean * strength,
        ParamHeadX: 12 * lean * strength,
        ParamHeadY: 4 * lean + 2 * swing,
        ParamEyeBallX: look * strength,
        ParamEyeBallY: -.37 * look,
        ParamPlume: .74 * look - .41 * lean,
        ParamWing: (reverse ? 17 : 3) * lean,
        ParamTail: -.75 * strength * lean
      };
    }
    case "tail": {
      return {
        ParamTail: Math.sin(3.9 * time),
        ParamPitch: -5 * swing,
        ParamFan: .75 * swing,
        ParamWing: 14 + 7 * swing
      };
    }
    case "sit":
    case "rise": {
      const perch = action === "sit" ? ease(time / 1.08) : 1 - ease(time / .91);

      return {
        ParamRest: perch,
        ParamHeadY: 22 * perch + 4 * lean,
        ParamHeadX: -7 * perch,
        ParamAngleZ: -9 * perch,
        ParamWing: 14 * Math.sin(Math.PI * perch),
        ParamPlume: -.7 * perch
      };
    }
    case "meow":
    case "yawn": {
      const trill = action === "meow";

      const open = trill ? (.6 + .38 * Math.sin(19 * time)) * lean : pulse(t, .4, 1.44, 1.75, 2.48);

      return {
        ParamHeadY: -5 * open,
        ParamAngleY: -.73 * open,
        ParamWing: (trill ? 12 : 19) * open,
        ParamPlume: (trill ? 1 : -.66) * open,
        ParamMouthOpenY: open,
        ParamEyeLOpen: 1 - (trill ? .27 : 1) * open,
        ParamEyeROpen: 1 - (trill ? .27 : 1) * open
      };
    }
    case "carry":
    case "struggle": {
      const flap = action === "struggle" ? 1 - Math.cos(14 * time) : 0;

      return {
        ParamJump: -10 - 2 * swing,
        ParamHeadY: 8 - 2 * flap,
        ParamWing: 14 + 11 * flap,
        ParamFan: .83 * swing,
        ParamPlume: .62 * swing,
        ParamAngleZ: 6 * swing,
        ParamPitch: -3 * flap,
        ParamTail: -.87 * swing,
        ParamMouthOpenY: .33 * flap
      };
    }
    case "lick":
    case "wash":
    case "scratch": {
      const preen = action === "lick";

      const wipe = action === "wash";

      const side = wipe ? -1 : 1;

      const tuck = (preen ? 53 : 43) + (wipe ? 6 : 4) * swing;

      return {
        ParamHeadX: side * lean * (preen ? 6 : 24),
        ParamHeadY: tuck * lean,
        ParamAngleZ: side * lean * (preen ? -9 : -22),
        ParamAngleX: side * .88 * look,
        ParamAngleY: .83 * look,
        ParamWing: (preen ? -6 : 7 + 9 * swing) * lean,
        ParamPlume: -.71 * look,
        ParamMouthOpenY: (.46 + .42 * swing) * lean,
        ParamEyeLOpen: 1 - look,
        ParamEyeROpen: 1 - look
      };
    }
    case "roll": {
      return {
        ParamAngleX: -.84 * look,
        ParamHeadX: -14 * lean,
        ParamHeadY: 16 * lean,
        ParamRest: .91 * lean,
        ParamAngleZ: -28 * lean,
        ParamPitch: -8 * lean,
        ParamWing: 22 * lean,
        ParamFan: .7 * swing
      };
    }
    case "cuddle": {
      return {
        ParamWing: 18 + 11 * swing,
        ParamHeadX: 7 * swing,
        ParamHeadY: 4 + 3 * swing,
        ParamPlume: .7 * swing,
        ParamAngleZ: -12 * swing,
        ParamSmile: 1,
        ParamMouthOpenY: .44 + .36 * swing
      };
    }
    default: {
      return {};
    }
  }
}
