/** 枫叶的斜向踏步、轻跃疾行、踢腿滚身与埋鼻睡眠。 */
import type IActionSurface from "../../rig/types/IActionSurface";
import type IActionPose from "../../rig/types/IActionPose";

/**
 * 肩胛伸展接住躯干，后肢延迟推地，长尾在髋部转向后追随。
 * @param p 物种动作时钟与桌面路线采样的关节参数。
 * @param stage 幼年、成长、成年分别为 0、1、2。
 * @param surface 本阶段的动作原画、画框和足底轮廓。
 * @returns 原画上的躯干、关节和足端控制量。
 */
export default function action(p: Record<string, number>, stage: number, surface: IActionSurface): IActionPose {
  const breath = p.ParamBreath;

  const tip = p.ParamTailTip;

  const tail = p.ParamTail;

  const t = p.ParamActionTime ?? 0;

  if (surface.action === "Sleep") {
    const ear = Math.max(0, Math.sin(t * 1.32 + .61)) ** 7 * Math.sin(11.3 * t);

    return {
      body: Array.of(0, 0, -.11 * breath, 1 + .008 * breath, 1 + .019 * breath, .554, 1),
      bones: [
        Array.of(.27, .604, .379, .198, .27, -.86 * breath, -1.23 * breath),
        Array.of(.232, .757, .814, .801, .183, 1.51 * tip, -.49 * breath, 1.5 * tail, -.91 * breath),
        Array.of(.66, .337, .544, .138, .116, -.82 * ear, ear, 2.81 * ear),
        Array.of(.78, .463, .881, .663, .146, .73 * (p.ParamSniff ?? 0), .79 * breath, .61 * ear)
      ]
    };
  }

  const baby = stage === 0;

  if (surface.action === "Roll") {
    const side = p.ParamRoll;

    const kick = Math.sin(t * (baby ? 7.1 : 6.3));

    const flick = Math.sin(t * 4 - .72);

    return {
      body: Array.of(12.2 * side + 2 * flick, 0, 1.32 * p.ParamAngleZ + 7 * side + 3 * flick, 1 - .045 * side ** 2, 1 + .032 * side ** 2, .498, .57),
      bones: [
        Array.of(.289, .776, .148, .411, .184, -2.54 * side, -1.8 * flick, 8.42 * tail - 3.12 * side, 1.8 * tip),
        Array.of(.346, .586, .311, .218, .123, -1.37 * side, -2.39 * kick, 9 * kick),
        Array.of(.368, .756, .382, .556, .103, 2 * side, 3.1 * kick, -11 * kick),
        Array.of(.527, .469, .542, .263, .103, 2.12 * kick, .32 * p.ParamLiftFR, -9 * side),
        Array.of(.587, .684, .606, .626, .107, -2 * kick, .31 * p.ParamLiftFL, 9 * side),
        Array.of(.683, .461, .783, .373, .161, -1.73 * side, 1.07 * flick, -5 * side)
      ]
    };
  }

  const run = surface.action === "Run";

  const hop = p.ParamJump * (run ? 1.83 : 1);

  const beat = p.ParamBob + p.ParamJump;

  const fore = p.ParamStepFL ?? 0;

  const rear = p.ParamStepHL ?? 0;

  const reach = (fore - rear) / 32;

  const tipX = baby ? .129 : .179;

  return {
    body: Array.of(0, hop + .83 * beat, .81 * p.ParamPitch + .71 * reach, 1 + .023 * reach, 1 - .006 * beat, .501, .612),
    bones: [
      Array.of(.348, .554, .137, .398, .167, 2.1 * tail, 1.71 * tip, 7.1 * tail + 3.6 * tip, 2.3 * tip),
      Array.of(.181, .401, tipX, run ? .263 : .18, .132, 1.43 * tip, 1.32 * tail, 9.8 * tip),
      Array.of(.63, .51, .81, baby ? .357 : .269, .161, 1.32 * reach, .42 * p.ParamHeadY, -.58 * p.ParamPitch),
      Array.of(.708, .286, run ? .65 : .601, .111, .091, -reach, p.ParamEarL, 12.1 * p.ParamEarL)
    ],
    feet: run ? [
      Array.of(.131, .339, .581, .173, rear + 9.5, hop - .56 * p.ParamLiftHL, .21 * (p.ParamTiltHL ?? 0), .27 * p.ParamLiftHL),
      Array.of(.869, .649, .554, .174, fore - 10.7, hop - .54 * p.ParamLiftFL, .22 * (p.ParamTiltFL ?? 0), -.26 * p.ParamLiftFL)
    ] : [
      Array.of(.188 - .073 * stage, .314, .491, .121, rear + 6, hop - .57 * p.ParamLiftHL, .23 * rear, .22 * p.ParamLiftHL),
      Array.of(.463, .431, .519, .107, (p.ParamStepHR ?? 0) - 3, hop - 6 - .51 * p.ParamLiftHR),
      Array.of(baby ? .685 : .613, .62, .44, .125, fore - 2, hop - .61 * p.ParamLiftFL, -.25 * fore, -.23 * p.ParamLiftFL),
      Array.of(.861, .724, .5, .133, (p.ParamStepFR ?? 0) - 6, hop - 6 - .59 * p.ParamLiftFR)
    ]
  };
}
