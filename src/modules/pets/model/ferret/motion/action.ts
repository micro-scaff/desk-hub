/** 麦芽的长脊柱波动、前后掌跟进和团身翻转。 */
import type IActionSurface from "../../rig/types/IActionSurface";
import type IActionPose from "../../rig/types/IActionPose";

/**
 * 屈腰先于后足收拢，背弧传向颈部时尾根反摆。
 * @param p 物种动作时钟与桌面路线采样的关节参数。
 * @param stage 幼年、成长、成年分别为 0、1、2。
 * @param surface 本阶段的动作原画、画框和足底轮廓。
 * @returns 原画上的躯干、关节和足端控制量。
 */
export default function action(p: Record<string, number>, stage: number, surface: IActionSurface): IActionPose {
  const breath = p.ParamBreath;

  const t = p.ParamActionTime ?? 0;

  if (surface.action === "Sleep") {
    const flick = Math.sin(8.7 * t) * Math.max(0, Math.sin(t * 1.7)) ** 6;

    return {
      body: Array.of(0, 0, -.16 * breath, 1 + .008 * breath, 1 + .019 * breath, .5, 1),
      bones: [
        Array.of(.275, .58, .404, .143, .236, -.79 * breath, -1.7 * breath),
        Array.of(.25, .74, .81, .87, .193, 1.3 * flick, -.79 * breath, 1.6 * p.ParamTail),
        Array.of(.73, .47, .74, .736, .142, .48 * (p.ParamSniff ?? 0), .69 * breath, .61 * flick),
        Array.of(.668, .398, .604, .26, .097, 0, flick, 4.3 * p.ParamEarL)
      ]
    };
  }

  const arch = p.ParamArch ?? 0;

  if (surface.action === "Roll") {
    const side = p.ParamRoll;

    const kick = Math.cos(t * 7.8);

    const curl = Math.sin(t * 4.62 - .86);

    return {
      body: Array.of(11 * side + 4 * curl, 0, -.55 * p.ParamPitch + 16 * side + 6 * curl, 1 - .1 * arch, 1 + .064 * arch, .51, .53),
      wave: Array.of(t * 4.62, 2.1, 1.63, 1.07),
      bones: [
        Array.of(.29, .73, .176, .16, .156, -2.6 * curl, -1.83 * kick, 6.4 * curl, -2.3 * side),
        Array.of(.352, .6, .339, .323, .116, 2.5 * side, 3 * kick, 12 * kick),
        Array.of(.428, .784, .487, .632, .112, -3.1 * kick, .3 * p.ParamLiftHL, -12 * kick),
        Array.of(.596, .449, .608, .171, .102, -3.2 * side, .29 * p.ParamLiftFR, -7 * curl),
        Array.of(.717, .55, .864, .286, .169, 2 * curl, 1.32 * side, -5 * side)
      ]
    };
  }

  const tip = p.ParamTailTip;

  const adult = stage === 2;

  const run = surface.action === "Run";

  const sway = p.ParamFlex ?? 0;

  const phase = Math.atan2(sway, 2 * arch - 1);

  const stride = p.ParamStepFL ?? 0;

  const rear = p.ParamStepHL ?? 0;

  const hop = run ? -5.1 * (1 - arch) : 0;

  const hind = run ? .068 : .164 - .046 * stage;

  const reach = run ? .877 : .673;

  const back = run ? .63 : .601;

  const feet = [
    Array.of(hind, .26, back, .132, rear + 4, hop - .57 * p.ParamLiftHL, .26 * (p.ParamTiltHL ?? 0), .28 * p.ParamLiftHL),
    Array.of(reach, .686, .544, .156, stride - (run ? 9 : 3), hop - .61 * p.ParamLiftFL, -.17 * stride, -.31 * p.ParamLiftFL)
  ];

  if (!run) {
    feet.push(Array.of(.352, .324, .641, .105, (p.ParamStepHR ?? 0) - 3, -6.1 - .5 * p.ParamLiftHR), Array.of(.895, .765, .49, .118, (p.ParamStepFR ?? 0) - 5, -6.7 - .63 * p.ParamLiftFR));
  }

  return {
    body: Array.of(0, hop + .67 * p.ParamBob, .65 * p.ParamPitch, 1.028 - .068 * arch, .975 + .047 * arch),
    wave: Array.of(phase - Math.PI / 2, run ? 3.6 : 1.9, adult ? 1.09 : 1.32, 1.6),
    bones: [
      Array.of(.27, back, .098, run ? .411 : .223, .148, 1.7 * sway, -1.4 * tip, 7 * p.ParamTail + 4 * tip, -2.1 * tip),
      Array.of(.633, .479, .816, .286, .192, -1.6 * arch, .57 * p.ParamHeadY, -.49 * p.ParamPitch),
      Array.of(.747, .264, .684, .184, .083, -arch, p.ParamEarL, 11 * p.ParamEarL)
    ],
    feet
  };
}
