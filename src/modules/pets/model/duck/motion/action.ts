/** 蛋黄的蹼掌滚动、助跑振翅、水面侧翻和藏喙入睡。 */
import type IActionSurface from "../../rig/types/IActionSurface";
import type IActionPose from "../../rig/types/IActionPose";

/**
 * 用宽蹼先后跟着地再压平，近侧翅膀和尾羽抵消横摆。
 * @param p 物种动作时钟与桌面路线采样的关节参数。
 * @param stage 幼年、成长、成年分别为 0、1、2。
 * @param surface 本阶段的动作原画、画框和足底轮廓。
 * @returns 原画上的躯干、关节和足端控制量。
 */
export default function action(p: Record<string, number>, stage: number, surface: IActionSurface): IActionPose {
  const t = p.ParamActionTime ?? 0;

  const breath = p.ParamBreath;

  const duckling = stage === 0;

  if (surface.action === "Sleep") {
    const tuck = Math.max(0, Math.sin(1.39 * t + .8)) ** 5;

    return {
      body: Array.of(0, 0, -.2 * breath, 1 + .009 * breath, 1 + .016 * breath, .52, 1),
      bones: [
        Array.of(.791, .439, duckling ? .647 : .72, .521, .183, -1.38 * tuck, .83 * breath + tuck, 1.36 * tuck),
        Array.of(.597, .62, .179, .705, .192, -.76 * breath, -1.32 * breath, .7 * breath),
        Array.of(.263, .536, .069, .417, .104, .55 * tuck, -.54 * breath)
      ]
    };
  }

  const fan = p.ParamFan ?? 0;

  const wing = p.ParamWing ?? 0;

  if (surface.action === "Roll") {
    const flop = wing / 25;

    const tilt = p.ParamAngleZ * .5 + 5;

    const paddle = Math.sin(7.3 * t);

    return {
      body: Array.of(1.3 * tilt + 4.6 * paddle, 0, 2.57 * tilt - 5.3 * paddle, 1 - .041 * flop, 1 + .02 * breath, .49, .55),
      bones: [
        Array.of(.36, .456, .322, .09, .19, -2.83 * flop, 1.6 * paddle, -.59 * fan),
        Array.of(.589, .653, .746, .863, .187, -2.4 * paddle, -2.6 * flop, .61 * fan),
        Array.of(.232, .519, .127, .338, .143, -2 * paddle, -3 * paddle, 10.3 * paddle),
        Array.of(.343, .728, .36, .626, .128, 2.73 * paddle, 1.68 * flop, -12 * paddle),
        Array.of(.674, .454, .798, .318, .174, .92 * paddle, -flop, -.34 * tilt)
      ]
    };
  }

  const run = surface.action === "Run";

  const sway = p.ParamShift ?? 0;

  const lift = p.ParamLiftL ?? 0;

  const far = p.ParamLiftR ?? 0;

  const pitch = p.ParamPitch - 3;

  const flap = wing - (run ? 19 : 11);

  const flutter = 1.1 * flap + (run ? .89 : .36) * fan;

  const head = .691 + stage * .048;

  return {
    body: Array.of(.51 * sway, p.ParamBob + 5, .89 * pitch, 1 + .006 * p.ParamTail, 1 - .004 * flap, .51, .671),
    bones: [
      Array.of(.612, .524, head, duckling ? .268 : .166, .172, -.39 * sway, -.61 * flap, -.52 * pitch),
      Array.of(.504, .52, .216, run ? .175 : .665, .184, -.67 * flap, -.31 * fan, flutter, .18 * fan),
      Array.of(.281, .566, .059, run ? .42 : .478, .131, -.68 * sway, 2.2 * p.ParamTail, 9 * p.ParamTail)
    ],
    feet: [
      Array.of(run ? .082 : .33, .354, .684, .167, (p.ParamStepL ?? 0) + (run ? 13 : 4), -.81 * lift, .34 * (p.ParamTiltL ?? 0) + .51 * lift, -.23 * lift),
      Array.of(.79, .59, .643, .186, (p.ParamStepR ?? 0) - (run ? 11 : 8), -1 - (run ? .91 : 1.61) * far, .47 * (p.ParamTiltR ?? 0) - .67 * far, -.31 * far)
    ]
  };
}
