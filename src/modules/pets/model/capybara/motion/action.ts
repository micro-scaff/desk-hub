/** 柚子的宽肩换重、四拍慢行、贴地疾跑和侧身伏睡。 */
import type IActionSurface from "../../rig/types/IActionSurface";
import type IActionPose from "../../rig/types/IActionPose";

/**
 * 保持背部平稳，后腿推地后将重量转给前腕，鼻端稍慢回落。
 * @param p 物种动作时钟与桌面路线采样的关节参数。
 * @param stage 幼年、成长、成年分别为 0、1、2。
 * @param surface 本阶段的动作原画、画框和足底轮廓。
 * @returns 原画上的躯干、关节和足端控制量。
 */
export default function action(p: Record<string, number>, stage: number, surface: IActionSurface): IActionPose {
  const breath = p.ParamBreath;

  const t = p.ParamActionTime ?? 0;

  const sniff = p.ParamSniff ?? 0;

  if (surface.action === "Sleep") {
    const ear = Math.max(0, Math.cos(1.17 * t)) ** 7 * Math.sin(9.3 * t);

    return {
      body: Array.of(0, 0, .12 * breath, 1 + .006 * breath, 1 + .017 * breath, .533, 1),
      bones: [
        Array.of(.348, .634, .292, .258, .231, -.53 * breath, -1.69 * breath),
        Array.of(.681, .605, .878, .821, .172, .62 * sniff, .92 * breath - .54 * sniff),
        Array.of(.698, .32, .667, .108, .114, -.82 * ear, .85 * ear, 2.64 * ear)
      ]
    };
  }

  if (surface.action === "Roll") {
    const roll = p.ParamAngleZ;

    const side = p.ParamPitch + 5;

    const kick = Math.sin(5.3 * t) * (.28 + .04 * roll);

    return {
      body: Array.of(1.34 * side, 0, 2.57 * side + 2.7 * kick, 1 - .002 * roll, 1 + .025 * breath, .46, .56),
      bones: [
        Array.of(.246, .344, .306, .09, .122, 1.61 * side, -2.14 * kick, 8.7 * kick),
        Array.of(.211, .614, .231, .473, .11, -1.78 * kick, .31 * p.ParamLiftHL, -9 * kick),
        Array.of(.496, .474, .548, .239, .116, -1.4 * kick, -2.67 * kick, -6 * kick),
        Array.of(.542, .731, .626, .611, .123, 2.31 * kick, .36 * p.ParamLiftFL, 7.39 * kick),
        Array.of(.67, .519, .736, .311, .164, .81 * sniff, -.18 * roll, -.64 * side)
      ]
    };
  }

  const run = surface.action === "Run";

  const adult = stage === 2;

  const base = p.ParamBob;

  const front = p.ParamStepFL ?? 0;

  const rear = p.ParamStepHL ?? 0;

  const pace = run ? .71 : .81;

  const rock = (p.ParamLiftFL - p.ParamLiftHL) / 16;

  const fore = p.ParamLiftFL;

  const hind = p.ParamLiftHL;

  const feet = [
    Array.of(run ? .108 : .067, .21, .587, .128, pace * rear + 6, -.51 * hind, .22 * (p.ParamTiltHL ?? 0), .24 * hind),
    Array.of(run ? .832 : .617 - .031 * stage, .558, .519, .145, pace * front - (run ? 10 : 3), -.59 * fore, .21 * (p.ParamTiltFL ?? 0), -.24 * fore)
  ];

  if (!run) {
    feet.push(
        Array.of(.351, .286, .627, .117, pace * (p.ParamStepHR ?? 0) - 3, -5 - .49 * p.ParamLiftHR),
        Array.of(.829, .713, .608, .139, pace * (p.ParamStepFR ?? 0) - 7, -5 - .53 * p.ParamLiftFR)
    );
  }

  const head = adult ? .277 : .358;

  return {
    body: Array.of(0, .82 * base - (run ? 2.8 : 0), .73 * p.ParamPitch - .51 * rock, 1 + .012 * rock, 1 - .004 * base, .469, .59),
    bones: [
      Array.of(.36, .669, .258, .382, .199, .12 * rear, -.35 * base, .41 * p.ParamPitch),
      Array.of(.594, .484, .784, head, .207, .64 * p.ParamHeadX, .69 * p.ParamHeadY, -.62 * p.ParamPitch),
      Array.of(.779, head, .931, head + .079, .134, .71 * sniff, -.63 * sniff, .58 * p.ParamAngleZ),
      Array.of(.593, .279, .554, .149, .099, -.91 * rock, .35 * base, 2.41 * rock)
    ],
    feet
  };
}
