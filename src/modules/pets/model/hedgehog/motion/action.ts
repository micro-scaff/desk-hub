/** 栗子的嗅探碎步、收刺滚动和蜷伏呼吸。 */
import type IActionSurface from "../../rig/types/IActionSurface";
import type IActionPose from "../../rig/types/IActionPose";

/**
 * 刺背由颈根向后收拢，鼻尖独立轻动，脚尖贴近身体。
 * @param p 物种动作时钟与桌面路线采样的关节参数。
 * @param stage 幼年、成长、成年分别为 0、1、2。
 * @param surface 本阶段的动作原画、画框和足底轮廓。
 * @returns 原画上的躯干、关节和足端控制量。
 */
export default function action(p: Record<string, number>, stage: number, surface: IActionSurface): IActionPose {
  const breath = p.ParamBreath;

  const sniff = p.ParamSniff ?? 0;

  if (surface.action === "Sleep") {
    const t = p.ParamActionTime ?? 0;

    const dream = Math.sin(14 * t) * Math.max(0, Math.sin(1.72 * t)) ** 5;

    return {
      body: Array.of(0, 0, -.18 * breath, 1 + .007 * breath, 1 + .02 * breath, .501, 1),
      bones: [
        Array.of(.36, .51, .18, .279, .211, -.69 * breath, -.81 * breath),
        Array.of(.67, .55, .828, .86, .158, .84 * sniff, .69 * breath + .41 * dream, .75 * dream),
        Array.of(.49, .64, .633, .822, .11, .91 * dream, -.78 * dream)
      ]
    };
  }

  if (surface.action === "Roll") {
    const curl = p.ParamCurl ?? 0;

    const tilt = p.ParamAngleZ;

    const tuck = Math.sin(8.2 * (p.ParamActionTime ?? 0)) * (1 - curl);

    return {
      body: Array.of(1.94 * tilt, 0, (3.35 - stage * .21) * tilt, 1 - .039 * curl, 1 + .031 * curl, .501, .52),
      bones: [
        Array.of(.53, .42, .866, .36, .173, -5 * curl, 3.1 * curl, -.42 * tilt),
        Array.of(.56, .53, .71, .61, .124, -2 * curl, 2 * tuck, 6 * tuck),
        Array.of(.407, .714, .572, .8, .126, 3 * tuck, -2.6 * curl, 11 * tuck),
        Array.of(.699, .74, .866, .767, .112, -3 * tuck, -3.6 * curl, -8 * tuck)
      ]
    };
  }

  const adult = stage === 2;

  const run = surface.action === "Run";

  const effort = (p.ParamLiftFL + p.ParamLiftHL) / 20;

  const rear = p.ParamStepHL ?? 0;

  const front = p.ParamStepFL ?? 0;

  const noseY = (run ? .588 : .404) + (adult ? .201 : 0);

  const crouch = p.ParamHeadY - 8;

  const pace = (adult ? .74 : .59) * (run ? 1 : .91);

  const near = run ? .734 : .534;

  const hind = run ? .048 : .119 - .018 * stage;

  const feet = [
    Array.of(hind, .14, .75, .089, pace * rear + 3, -.46 * p.ParamLiftHL, -.17 * rear, .15 * p.ParamLiftHL),
    Array.of(near, .549, .671, .11, pace * front - 1.7, -.48 * p.ParamLiftFL, -.18 * front, -.15 * p.ParamLiftFL),
    Array.of(adult ? .779 : .86, .688, .689, .092, .54 * (p.ParamStepFR ?? 0) - 2, -5 - .49 * p.ParamLiftFR)
  ];

  if (!run || adult) {
    feet.push(Array.of(run ? .18 : .339, .273, .756, .091, .58 * (p.ParamStepHR ?? 0), -5.4 - .41 * p.ParamLiftHR));
  }

  return {
    body: Array.of(0, .81 * p.ParamBob - (run ? 3.4 * effort : 0), p.ParamPitch, 1 + .012 * effort, 1 - .01 * p.ParamBob),
    bones: [
      Array.of(.545, .56, .816, noseY, .186, .47 * sniff, .43 * crouch, .31 * crouch),
      Array.of(.814, noseY, .94, noseY, .071, 1.19 * sniff, -.91 * sniff, 1.57 * sniff),
      Array.of(.246, .47, .36, .17, .23, .19 * rear, -.37 * p.ParamBob, -.64 * p.ParamPitch)
    ],
    feet
  };
}
