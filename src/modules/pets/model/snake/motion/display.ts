/** 小蛇的探信、缩颈、侧卷和受惊扭动，波峰从吻部传向颈根。 */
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

  const t = time % 4.17;

  const lift = pulse(t, .31, 1.01, 2.61, 3.77);

  const eyes = pulse(t, .12, .43, 2.72, 3.28);

  const turn = Math.sin(3.2 * time);

  switch (action) {
    case "look":
    case "turn": {
      const glance = action === "turn" ? -1 : 1;

      return {
        ParamAngleX: glance * lift,
        ParamAngleZ: glance * (16 - stage) * lift,
        ParamHeadX: (27 + 2 * stage) * lift * glance,
        ParamHeadY: (action === "turn" ? 11 : -8) * lift,
        ParamEyeBallX: eyes * glance,
        ParamTail: -.9 * glance * lift,
        ParamTongue: .48 * eyes
      };
    }
    case "tail": {
      return {
        ParamTail: Math.sin(6 * time),
        ParamHeadX: -11 * turn,
        ParamHeadY: 7 * Math.cos(3.2 * time),
        ParamAngleZ: 9 * turn
      };
    }
    case "sit":
    case "rise": {
      const rest = action === "sit" ? ease(time / 1.35) : 1 - ease(time / 1.58);

      return {
        ParamRest: .87 * rest,
        ParamHeadY: 41 * rest + 2 * turn,
        ParamAngleZ: 8 * rest,
        ParamTail: -.7 * rest,
        ParamTongue: 0
      };
    }
    case "meow": {
      const scent = pulse(t, .33, .63, 1.12, 1.34) + pulse(t, 1.53, 1.84, 2.23, 2.67);

      return {
        ParamTongue: (.86 + .14 * Math.cos(19 * time)) * scent,
        ParamMouthOpenY: .23 * scent,
        ParamHeadX: 16 * scent,
        ParamHeadY: 12 * scent,
        ParamAngleX: .75 * lift,
        ParamEyeBallY: .8 * scent
      };
    }
    case "lick":
    case "yawn": {
      const lick = action === "lick";

      const open = lick ? pulse(t, .3, .78, 1.41, 1.69) + pulse(t, 1.83, 2.03, 2.27, 2.56) : lift;

      return {
        ParamTongue: lick ? .38 * open : 0,
        ParamHeadY: (lick ? 14 : -11) * open,
        ParamMouthOpenY: (lick ? .46 : 1) * open,
        ParamEyeLOpen: 1 - open,
        ParamEyeROpen: 1 - open
      };
    }
    case "carry":
    case "struggle": {
      const wriggle = action === "struggle" ? Math.sin(11 * time) * lift : 0;

      return {
        ParamJump: -13 + 2 * turn,
        ParamHeadX: 9 * turn + 17 * wriggle,
        ParamHeadY: 13 + 7 * wriggle,
        ParamAngleZ: 7 * turn + 14 * wriggle,
        ParamTail: Math.sin(3.2 * time - 1.13) + .61 * wriggle,
        ParamTongue: .4 * Math.abs(wriggle)
      };
    }
    case "roll":
    case "wash": {
      const side = action === "roll" ? -1 : 1;

      return {
        ParamRest: lift,
        ParamHeadX: (21 * side + 6 * turn) * lift,
        ParamHeadY: (47 + 4 * turn) * lift,
        ParamAngleZ: (-26 * side - 7 * turn) * lift,
        ParamEyeLOpen: 1 - eyes,
        ParamEyeROpen: 1 - eyes,
        ParamTail: -side * lift,
        ParamTongue: 0
      };
    }
    case "scratch": {
      return {
        ParamHeadX: 24 * turn * lift,
        ParamHeadY: (11 + 9 * Math.cos(3.2 * time)) * lift,
        ParamAngleX: .86 * turn * lift,
        ParamAngleZ: 17 * Math.sin(3.2 * time - .55) * lift,
        ParamTail: -.81 * turn,
        ParamTongue: 0
      };
    }
    case "cuddle": {
      return {
        ParamHeadX: 8 * turn,
        ParamHeadY: 21 * lift + 3 * turn,
        ParamAngleZ: 12 * turn,
        ParamSmile: 1,
        ParamMouthOpenY: .4 * lift,
        ParamEyeLOpen: 1 - .91 * lift,
        ParamEyeROpen: 1 - .91 * lift,
        ParamTongue: .27 * lift
      };
    }
    default: {
      return {};
    }
  }
}
