/** 豆豆的贴地碎步、短冲、滚成毛球与抱掌睡眠。 */
import type IActionSurface from "../../rig/types/IActionSurface";
import type IActionPose from "../../rig/types/IActionPose";

/**
 * 后足交接期间先托起腹部，前掌落地时颊囊稍晚回弹。
 * @param p 物种动作时钟与桌面路线采样的关节参数。
 * @param stage 幼年、成长、成年分别为 0、1、2。
 * @param surface 本阶段的动作原画、画框和足底轮廓。
 * @returns 原画上的躯干、关节和足端控制量。
 */
export default function action(p: Record<string, number>, stage: number, surface: IActionSurface): IActionPose {
  const t = p.ParamActionTime ?? 0;

  const air = p.ParamBreath;

  const nose = p.ParamNose ?? 0;

  const cheek = (p.ParamPuff ?? 0) - .21;

  if (surface.action === "Sleep") {
    const whisk = Math.sin(9.7 * t) * Math.max(0, Math.cos(2 * t)) ** 4;

    return {
      body: Array.of(0, 0, .42 * air, 1 + .013 * air, 1 + .025 * air, .46, 1),
      bones: [
        Array.of(.48, .47, .79, .68, .26, .48 * nose, -.69 * air, .73 * cheek),
        Array.of(.62, .85, .82, .82, .16, .76 * whisk, -.67 * whisk),
        Array.of(.6, .44, .64, .24, .127, 0, -1.1 * air, 1.8 * whisk)
      ]
    };
  }

  if (surface.action === "Roll") {
    const spin = p.ParamRoll;

    const scull = Math.sin(6.8 * t + .56 * stage);

    const reach = -spin + .26 * scull;

    return {
      body: Array.of(25 * spin + 8 * scull, 0, (36 - 2 * stage) * spin + 12 * scull, 1 - .04 * spin, 1 + .032 * spin, .46, .54),
      bones: [
        Array.of(.24, .38, .23, .146, .164, -2 * scull, -3.7 * reach, -11 * scull),
        Array.of(.28, .72, .36, .56, .137, 1.9 * scull, .23 * p.ParamLiftHR, 7 * scull),
        Array.of(.61, .45, .55, .3, .13, -3 * reach, .13 * p.ParamLiftFR, -10 * reach),
        Array.of(.67, .33, .83, .26, .18, -.56 * reach, 2 * scull, -5 * spin)
      ]
    };
  }

  const dash = surface.action === "Run";

  const press = p.ParamBob - 1.6 * Math.max(0, p.ParamBob);

  const stride = p.ParamStepFL ?? 0;

  const back = p.ParamStepHL ?? 0;

  const bounce = dash ? 1.35 * p.ParamBob : .88 * press;

  const rate = 1.14 - .11 * stage;

  const reach = dash ? .77 : .49 + .038 * stage;

  return {
    body: Array.of(0, bounce, p.ParamPitch * rate, 1 + .011 * press, 1 - .012 * p.ParamBob),
    bones: [
      Array.of(.51, .51, .81, .57, .26, .52 * p.ParamHeadX, .45 * (p.ParamHeadY - 2), -.32 * p.ParamPitch),
      Array.of(.57, .54, .73, .68, .155, 3 * cheek, 4 * cheek - .27 * bounce),
      Array.of(.67, .32, .61, .17, .113, 0, p.ParamEarL, -12 * p.ParamEarL)
    ],
    feet: [
      Array.of(.081, .16, .66, .129, back + (dash ? 11 : 6), -.37 * p.ParamLiftHL, .14 * (p.ParamTiltHL ?? 0), .13 * p.ParamLiftHL),
      Array.of(reach, reach - .12, .65, .111, stride - (dash ? 8 : 0), -.43 * p.ParamLiftFL, .22 * (p.ParamTiltFL ?? 0), -.14 * p.ParamLiftFL),
      Array.of(dash ? .932 : .81, .72, .61, .092, (p.ParamStepFR ?? 0) - 4, -6 - .45 * p.ParamLiftFR, .14 * (p.ParamTiltFR ?? 0))
    ]
  };
}
