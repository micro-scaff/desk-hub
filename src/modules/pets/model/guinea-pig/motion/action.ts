/** 芋圆的贴地碎步、侧滚收掌和团睡。 */
import type IActionSurface from "../../rig/types/IActionSurface";
import type IActionPose from "../../rig/types/IActionPose";

/**
 * 由短脚和重心的交替偏移表现小跑，保持低垂腹线。
 * @param p 物种动作时钟与桌面路线采样的关节参数。
 * @param stage 幼年、成长、成年分别为 0、1、2。
 * @param surface 本阶段的动作原画、画框和足底轮廓。
 * @returns 原画上的躯干、关节和足端控制量。
 */
export default function action(p: Record<string, number>, stage: number, surface: IActionSurface): IActionPose {
  const t = p.ParamActionTime ?? 0;

  const breath = p.ParamBreath;

  const nose = p.ParamNose ?? 0;

  if (surface.action === "Sleep") {
    const twitch = Math.cos(t * 13) * Math.max(0, Math.sin(t * 2.12)) ** 6;

    return {
      body: Array.of(0, 0, .16 * breath, 1 + .008 * breath, 1 + .018 * breath, .55, 1),
      bones: [
        Array.of(.36, .71, .28, .12, .29, -.67 * breath, -1.6 * breath),
        Array.of(.57, .35, .47, .54, .129, .89 * twitch, twitch, 2.9 * twitch),
        Array.of(.75, .69, .84, .87, .132, nose, .52 * breath + .46 * twitch)
      ]
    };
  }

  const adult = stage === 2;

  if (surface.action === "Roll") {
    const side = p.ParamRoll;

    const rock = p.ParamRock ?? 0;

    const curl = Math.abs(side);

    const paw = Math.sin(t * (adult ? 7.8 : 9.14));

    return {
      body: Array.of(12 * side + .68 * rock, 0, 1.43 * rock + 14 * side, 1 - .042 * curl, 1 + .024 * curl, .48, .53),
      bones: [
        Array.of(.28, .56, .26, .31, .123, -1.9 * side, -3.2 * paw, 9 * paw),
        Array.of(.24, .59, .31, .77, .15, 2.6 * paw, -2.1 * side, 6 * side),
        Array.of(.58, .41, .52, .31, .097, -.22 * p.ParamLiftFL, 2 * paw, -6 * paw),
        Array.of(.64, .61, .65, .72, .088, -.26 * p.ParamLiftFR, -1.7 * paw, 6 * paw),
        Array.of(.67, .57, .82, .4, .174, 1.2 * nose, -2 * side, -.38 * rock)
      ]
    };
  }

  const run = surface.action === "Run";

  const front = p.ParamStepFL ?? 0;

  const back = p.ParamStepHL ?? 0;

  const squash = (p.ParamLiftFL + p.ParamLiftHL) / 29;

  const sway = .07 * (front - back);

  const pop = run ? -3 * squash : 0;

  const stride = adult ? .73 : .61;

  const near = run ? .726 : .5 + .06 * stage;

  const pose: IActionPose = {
    body: Array.of(.27 * sway, pop + p.ParamBob, .64 * p.ParamPitch, 1 + .013 * squash, 1 - .008 * p.ParamBob),
    bones: [
      Array.of(.39, .68, .24, .31, .22, -.71 * sway, .29 * p.ParamBob, 1.2 * sway),
      Array.of(.59, .58, .86, .44, .18, .77 * nose, .31 * p.ParamHeadY, -.51 * p.ParamPitch),
      Array.of(.55, .2, .46, .36, .106, .34 * sway, 2 * p.ParamEarL, 10 * p.ParamEarL - 2 * sway)
    ],
    feet: [
      Array.of(.066, .159, .68, .11, 3 + stride * back, -.36 * p.ParamLiftHL, .21 * back, .18 * p.ParamLiftHL),
      Array.of(run ? .2 : .34, .29, .72, .083, stride * (p.ParamStepHR ?? 0), -6 - .36 * p.ParamLiftHR),
      Array.of(near, .56, .64, .116, stride * front - 2, -.38 * p.ParamLiftFL, -.23 * front, -.14 * p.ParamLiftFL),
      Array.of(run ? .876 : .81, .717, adult && run ? .597 : .664, .096, stride * (p.ParamStepFR ?? 0) - 4, -5 - .39 * p.ParamLiftFR)
    ]
  };

  return pose;
}
