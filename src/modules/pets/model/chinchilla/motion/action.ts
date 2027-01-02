/** 云朵的后腿弹跳、蓬尾缓冲和大耳随动。 */
import type IActionSurface from "../../rig/types/IActionSurface";
import type IActionPose from "../../rig/types/IActionPose";

/**
 * 前掌着地后折肘，脚跟发力伸展，尾尖延迟反摆。
 * @param p 物种动作时钟与桌面路线采样的关节参数。
 * @param stage 幼年、成长、成年分别为 0、1、2。
 * @param surface 本阶段的动作原画、画框和足底轮廓。
 * @returns 原画上的躯干、关节和足端控制量。
 */
export default function action(p: Record<string, number>, stage: number, surface: IActionSurface): IActionPose {
  const t = p.ParamActionTime ?? 0;

  const breath = p.ParamBreath;

  const nose = p.ParamNose ?? 0;

  const ear = .5 * p.ParamEarR + p.ParamEarL;

  if (surface.action === "Sleep") {
    const flick = Math.max(0, Math.sin(t * 1.47 + stage)) ** 7 * Math.sin(9 * t);

    return {
      body: Array.of(0, 0, -.32 * breath, 1 + .009 * breath, 1 + .023 * breath, .52, 1),
      bones: [
        Array.of(.24, .64, .36, .18, .24, -.71 * breath, -1.2 * breath),
        Array.of(.62, .41, .53, .08, .18, -1.1 * flick, ear, 2.6 * flick + 3 * ear),
        Array.of(.69, .62, .84, .82, .13, .91 * nose, .5 * breath)
      ]
    };
  }

  if (surface.action === "Roll") {
    const tip = -p.ParamRoll;

    const kick = Math.sin(8.2 * t) * (.28 + .72 * tip);

    const rock = (p.ParamRock ?? 0) + 4 * kick;

    return {
      body: Array.of(1.17 * rock + 8 * kick, 0, 1.78 * rock + 14 * kick + 6, 1 - .026 * tip, 1 + .035 * tip, .53, .56),
      bones: [
        Array.of(.28, .67, .16, .24, .18, -2 * tip, 2.4 * kick, -8 * kick, 3 * tip),
        Array.of(.31, .42, .46, .12, .118, -2 * kick, .22 * p.ParamLiftHR, 13 * kick),
        Array.of(.57, .41, .61, .23, .11, 2.5 * kick, .26 * p.ParamLiftFR, -8 * kick),
        Array.of(.76, .43, .88, .76, .18, .41 * rock, 2 * ear, -.7 * rock)
      ]
    };
  }

  const run = surface.action === "Run";

  const adult = stage === 2;

  const hop = .76 * p.ParamJump;

  const air = -hop / 21;

  const squat = .72 * p.ParamBob;

  const tip = 5 * p.ParamTail + 6 * p.ParamTailTip;

  const rear = p.ParamStepHL ?? 0;

  const fore = p.ParamStepFL ?? 0;

  const hock = p.ParamLiftHL;

  const elbow = p.ParamLiftFL;

  // 腾空图两后足并列，落地时共用跗关节，避免拉开相连的脚趾。
  return {
    body: Array.of(0, hop + squat, .69 * p.ParamPitch, 1 + .054 * air + .004 * squat, 1 - .031 * air - .009 * squat, .43, .63),
    bones: [
      Array.of(.28, .52, .11, run ? .36 : .17, .207, -2.3 * air, 2.2 * p.ParamTailTip, tip, -2 * p.ParamTail),
      Array.of(.59, .56, .83, .45, .21, air, .46 * p.ParamHeadY, -.31 * p.ParamPitch),
      Array.of(.62, .35, .5, .21, .14, -1.83 * air, 2.2 * ear, 11 * ear),
      Array.of(.79, .26, .83, .07, .118, -air, p.ParamEarR, (adult ? -9 : -15) * p.ParamEarR)
    ],
    feet: run ? [
      Array.of(adult ? .22 : .31, .46, .55, .155, 1 + rear, hop - .57 * hock, .21 * (p.ParamTiltHL ?? 0), .21 * hock),
      Array.of(.886, .68, .52, .153, fore - 9, hop - .71 * elbow, -.38 * fore, -.32 * elbow)
    ] : [
      Array.of(adult ? .13 : .24, .27, .68, .12, 2 + rear, hop - .42 * hock, 3 * air, .27 * hock),
      Array.of(adult ? .36 : .45, .42, .67, .1, (p.ParamStepHR ?? 0) - 3, hop - 6 - .46 * p.ParamLiftHR, 4 * air),
      Array.of(stage === 0 ? .55 : .71, .61, .59, .113, fore, hop - .43 * elbow, .23 * fore, -.25 * elbow),
      Array.of(adult ? .91 : .8, .76, .64, .089, (p.ParamStepFR ?? 0) - 4, hop - 7 - .46 * p.ParamLiftFR)
    ]
  };
}
