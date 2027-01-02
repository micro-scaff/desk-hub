/** 冰糖的左右换重、腹滑划水、翻身和低头入睡。 */
import type IActionSurface from "../../rig/types/IActionSurface";
import type IActionPose from "../../rig/types/IActionPose";

/**
 * 行走时双鳍反向稳定重心，滑行时重心压向腹部，后蹼交替划动。
 * @param p 物种动作时钟与桌面路线采样的关节参数。
 * @param stage 幼年、成长、成年分别为 0、1、2。
 * @param surface 本阶段的动作原画、画框和足底轮廓。
 * @returns 原画上的躯干、关节和足端控制量。
 */
export default function action(p: Record<string, number>, stage: number, surface: IActionSurface): IActionPose {
  const t = p.ParamActionTime ?? 0;

  const breath = p.ParamBreath;

  if (surface.action === "Sleep") {
    const settle = Math.max(0, Math.cos(t * 1.2)) ** 7;

    return {
      body: Array.of(0, 0, .14 * breath, 1 + .006 * breath, 1 + .02 * breath, .593, 1),
      bones: [
        Array.of(.413, .659, .347, .236, .249, -.81 * breath, -1.4 * breath),
        Array.of(.713, .554, .866, .777, .176, -1.14 * settle, .96 * breath, .81 * settle),
        Array.of(.472, .605, .223, .892, .16, -.78 * breath, -.37 * settle, 1.08 * breath)
      ]
    };
  }

  const adult = stage === 2;

  const shift = p.ParamShift ?? 0;

  const wing = p.ParamWing ?? 0;

  const fan = p.ParamFan ?? 0;

  if (surface.action === "Roll") {
    const paddle = Math.sin(6.42 * t);

    const side = p.ParamAngleZ * .61 + 6;

    return {
      body: Array.of(shift + 3 + 3.6 * paddle, 0, 2.42 * side + 5.1 * paddle, 1 - .0013 * fan, 1 + .02 * breath, .504, .59),
      bones: [
        Array.of(.571, .359, .491, .071, .119, -1.52 * paddle, -1.53 * paddle, .69 * wing + 5 * paddle),
        Array.of(.626, .701, .861, .913, .139, -1.37 * paddle, 1.42 * paddle, -.45 * fan),
        Array.of(.369, .472, .147, .247, .125, 1.3 * paddle, 2.1 * paddle, -8 * paddle),
        Array.of(.289, .619, .186, .653, .13, -3.26 * paddle, -1.32 * paddle, 11 * paddle),
        Array.of(.708, .476, .84, adult ? .312 : .414, .155, .31 * shift, -.43 * paddle, -.39 * side)
      ]
    };
  }

  const left = p.ParamLiftL ?? 0;

  const right = p.ParamLiftR ?? 0;

  if (surface.action === "Run") {
    const slide = p.ParamSlide ?? 0;

    const paddle = .5 * (left - right);

    const thrust = p.ParamStepL ?? 0;

    const roll = .41 * p.ParamAngleZ - .12 * paddle;

    return {
      body: Array.of(.37 * shift, -2 + .27 * paddle, roll, .961 + .05 * slide, 1.019 - .044 * slide, .513, .871),
      bones: [
        Array.of(.619, .511, .736, .266, .207, -1.63 + 2.9 * slide, 1.78 * slide, -.76 * roll),
        Array.of(.59, .55, .304, .901, .171, -.83 * paddle, -.27 * fan, .36 * (wing - 42) - .93 * paddle, -.23 * thrust),
        Array.of(.763, .591, .921, .786, .132, .33 * paddle, -.16 * fan, .89 * paddle),
        Array.of(.239, .695, .071, .787, .145, -.23 * thrust, .79 * paddle, -1.37 * paddle)
      ]
    };
  }

  const lean = p.ParamPitch - 3;

  return {
    body: Array.of(.83 * shift, p.ParamBob + 5, .83 * lean, 1 + .002 * fan, 1 - .004 * (p.ParamBob + 6), .53, .787),
    bones: [
      Array.of(.572, .399, .68, .185, .192, -.49 * shift, .14 * fan, -.52 * lean),
      Array.of(.506, .417, .072, .593, .16, -.27 * shift, 1.67 * p.ParamTail, .66 * fan - .49 * lean),
      Array.of(.748, .42, .937, .63, .128, .34 * shift, -.18 * fan, -.69 * fan)
    ],
    feet: [
      Array.of(adult ? .278 : .333, .38, .726, .142, 3 + (p.ParamStepL ?? 0), -.7 * left, .31 * (p.ParamTiltL ?? 0), -.22 * left),
      Array.of(.764, .683, .657, .163, (p.ParamStepR ?? 0) - 5, -3 - .89 * right, .29 * (p.ParamTiltR ?? 0) - .62 * right, -.32 * right)
    ]
  };
}
