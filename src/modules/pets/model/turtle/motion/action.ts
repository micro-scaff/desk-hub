/** 慢慢的三足支撑爬行、翻壳摆腿和缩颈伏睡。 */
import type IActionSurface from "../../rig/types/IActionSurface";
import type IActionPose from "../../rig/types/IActionPose";

/**
 * 甲片维持刚体，颈部单独伸缩，手腕外拨后再放平。
 * @param p 物种动作时钟与桌面路线采样的关节参数。
 * @param stage 幼年、成长、成年分别为 0、1、2。
 * @param surface 本阶段的动作原画、画框和足底轮廓。
 * @returns 原画上的躯干、关节和足端控制量。
 */
export default function action(p: Record<string, number>, stage: number, surface: IActionSurface): IActionPose {
  const t = p.ParamActionTime ?? 0;

  const breath = p.ParamBreath;

  const small = stage === 0;

  if (surface.action === "Sleep") {
    const tucked = Math.sin(t * 1.33 - .52);

    return {
      body: Array.of(0, -.41 * breath, -.13 * breath, 1, 1.002),
      bones: [
        Array.of(.61, .67, small ? .74 : .889, .849, .192, 1.21 * tucked, -.82 * breath, .97 * tucked),
        Array.of(.59, .65, .65, .91, .137, -.48 * tucked, .45 * breath),
        Array.of(.24, .71, .16, .94, .13, 0, .45 * breath)
      ]
    };
  }

  if (surface.action === "Roll") {
    const tilt = p.ParamPitch;

    const push = Math.sin(5.41 * t);

    const pull = Math.sin(5.41 * t - 1.74);

    return {
      body: Array.of(1.3 * tilt, 0, 2.17 * tilt + 2.65 * push, 1, 1, .54, .57),
      bones: [
        Array.of(.224, .49, .048, .58, .139, 1.57 * pull, 1.88 * push, -12 * push),
        Array.of(.29, .67, .24, .862, .114, 2.8 * push, -1.78 * pull, 11 * pull),
        Array.of(.403, .3, .386, .42, .12, 1.65 * pull, 2.52 * push, -9.1 * pull),
        Array.of(.672, .64, .657, .934, .139, -2.19 * push, -1.91 * pull, -9.5 * push),
        Array.of(.633, .495, .906, .372, .169, -.21 * p.ParamHeadY, .19 * p.ParamHeadY, -.46 * p.ParamAngleZ)
      ]
    };
  }

  const run = surface.action === "Run";

  const reach = p.ParamHeadX - 11;

  const bob = p.ParamHeadY - 10;

  const fl = p.ParamLiftFL;

  const hl = p.ParamLiftHL;

  const front = p.ParamStepFL ?? 0;

  const rear = p.ParamStepHL ?? 0;

  const neck = run ? .53 + .07 * stage : .38 - .042 * stage;

  const bend = run ? .77 : 1;

  return {
    body: Array.of(0, p.ParamBob, .79 * p.ParamPitch, 1, 1, .43, .68),
    bones: [
      Array.of(.643, .563, .867, neck, .189, reach, .95 * bob, .53 * p.ParamAngleZ, -1.35 * bob),
      Array.of(.82, neck, .956, neck, .09, .21 * reach, -.25 * bob, -.61 * p.ParamPitch)
    ],
    feet: [
      Array.of(.078, .167, .674, .105, .88 * rear + 1.76, -.66 * hl, -bend * hl, -.31 * hl),
      Array.of(run ? .29 : .34, .338, .779, .085, .82 * (p.ParamStepHR ?? 0), -6.1 - .57 * p.ParamLiftHR, .48 * p.ParamLiftHR),
      Array.of(run ? .672 : .507, .539, .566, .143, .83 * front, -.78 * fl, -.65 * fl, .37 * fl),
      Array.of(run ? .818 : .856, .759, .632, .107, .81 * (p.ParamStepFR ?? 0) - 2, -6.8 - .76 * p.ParamLiftFR, -.37 * p.ParamLiftFR)
    ]
  };
}
