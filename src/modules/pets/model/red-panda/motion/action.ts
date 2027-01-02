/** 团子的宽掌慢踏、负重小跑、收爪翻身和环尾蜷睡。 */
import type IActionSurface from "../../rig/types/IActionSurface";
import type IActionPose from "../../rig/types/IActionPose";

/**
 * 重心沿掌底左右迁移，粗尾分两节滞后摆动，头部保持稳定。
 * @param p 物种动作时钟与桌面路线采样的关节参数。
 * @param stage 幼年、成长、成年分别为 0、1、2。
 * @param surface 本阶段的动作原画、画框和足底轮廓。
 * @returns 原画上的躯干、关节和足端控制量。
 */
export default function action(p: Record<string, number>, stage: number, surface: IActionSurface): IActionPose {
  const breath = p.ParamBreath;

  const tip = p.ParamTailTip;

  const t = p.ParamActionTime ?? 0;

  if (surface.action === "Sleep") {
    const flick = Math.max(0, Math.sin(1.28 * t + .93)) ** 6 * Math.cos(8.4 * t);

    return {
      body: Array.of(0, 0, -.22 * breath, 1 + .007 * breath, 1 + .021 * breath, .467, 1),
      bones: [
        Array.of(.249, .527, .293, .211, .226, -.58 * breath, -.94 * breath),
        Array.of(.661, .458, .636, .635, .189, .81 * flick, .97 * breath, .78 * flick),
        Array.of(.681, .291, .618, .084, .127, -.72 * flick, 1.13 * flick, 2.76 * flick),
        Array.of(.249, .748, .703, .829, .21, 1.31 * tip, -.74 * breath, 2.93 * tip, -.58 * breath)
      ]
    };
  }

  const tail = p.ParamTail;

  if (surface.action === "Roll") {
    const side = p.ParamRoll;

    const kick = Math.sin(5.81 * t + .43);

    const fore = Math.sin(5.81 * t - 1.21);

    return {
      body: Array.of(13.8 * side - 3 * fore, 0, -.6 * p.ParamPitch + 19 * side - 4 * fore, 1 - .031 * side ** 2, 1 + .023 * breath, .474, .52),
      bones: [
        Array.of(.303, .62, .168, .829, .186, -2.62 * side, -1.7 * kick, -6.1 * tail, 2.1 * tip),
        Array.of(.338, .514, .343, .189, .121, -2.42 * kick, -2 * side, 9.21 * kick),
        Array.of(.472, .593, .526, .483, .11, 2 * side, 3.53 * kick, -11.4 * kick),
        Array.of(.588, .44, .551, .123, .103, 2 * fore, .42 * p.ParamLiftFR, -7 * fore),
        Array.of(.761, .558, .799, .474, .129, -2.18 * fore, .46 * p.ParamLiftFL, -7 * side),
        Array.of(.688, .344, .834, .293, .146, -1.38 * side, 1.13 * kick, -4.3 * side)
      ]
    };
  }

  const run = surface.action === "Run";

  const sway = p.ParamShift ?? 0;

  const front = p.ParamStepFL ?? 0;

  const rear = p.ParamStepHL ?? 0;

  const hop = run ? -4.32 - 1.68 * p.ParamBob : 0;

  const spread = (stage === 2 ? .016 : .024) * sway;

  const tipY = run ? .317 : .153;

  return {
    body: Array.of(.43 * sway, hop + 1.23 * p.ParamBob, .9 * p.ParamPitch, 1 + .41 * spread, 1 - .007 * p.ParamBob, .482, .638),
    bones: [
      Array.of(.293, .539, .151, .333, .184, -1.5 * tail, 2.1 * tail, 5.7 * tail + 2.1 * tip, -1.63 * tip),
      Array.of(.162, .401, .129, tipY, .177, 1.71 * tip, 1.82 * tail, 6.64 * tip),
      Array.of(.626, .508, .804, .383, .169, -.59 * sway, .41 * p.ParamHeadY, -.69 * p.ParamPitch),
      Array.of(.636, .403, .554, .282, .103, -.32 * sway, 1.92 * p.ParamEarL, 9.84 * p.ParamEarL)
    ],
    feet: run ? [
      Array.of(.166, .314, .533, .157, 7 + rear, -.62 * p.ParamLiftHL, .17 * rear, .24 * p.ParamLiftHL),
      Array.of(.822, .627, .497, .194, front - 8, -.69 * p.ParamLiftFL, -.21 * front, -.29 * p.ParamLiftFL)
    ] : [
      Array.of(.106, .239, .556, .133, rear + 4, -.57 * p.ParamLiftHL, .21 * rear, .29 * p.ParamLiftHL),
      Array.of(.387, .31, .609, .099, (p.ParamStepHR ?? 0) - 3, -5 - .5 * p.ParamLiftHR),
      Array.of(.591, .61, .492, .13, front, -.63 * p.ParamLiftFL, -.23 * front, -.27 * p.ParamLiftFL),
      Array.of(.87, .721, .554, .135, (p.ParamStepFR ?? 0) - 4, -6 - .53 * p.ParamLiftFR)
    ]
  };
}
