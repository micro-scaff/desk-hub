/** 糯米的长后足并蹬、短跳、扭身和蜷睡。 */
import type IActionSurface from "../../rig/types/IActionSurface";
import type IActionPose from "../../rig/types/IActionPose";

/**
 * 前掌先承重，后蹬时腰腹展开，双耳对俯仰的响应有相位差。
 * @param p 物种动作时钟与桌面路线采样的关节参数。
 * @param stage 幼年、成长、成年分别为 0、1、2。
 * @param surface 本阶段的动作原画、画框和足底轮廓。
 * @returns 原画上的躯干、关节和足端控制量。
 */
export default function action(p: Record<string, number>, stage: number, surface: IActionSurface): IActionPose {
  const t = p.ParamActionTime ?? 0;

  const breath = p.ParamBreath;

  const nose = p.ParamNose ?? 0;

  const mass = 1.11 - .1 * stage;

  if (surface.action === "Sleep") {
    const flick = Math.max(0, Math.cos(1.6 * t - .3)) ** 8 * Math.sin(11 * t);

    return {
      body: Array.of(0, 0, .24 * breath, 1 + .006 * breath, 1 + .021 * breath, .57, .99),
      bones: [
        Array.of(.35, .74, .27, .33, .26, -.65 * breath, -1.4 * breath),
        Array.of(.68, .37, .34, .079, .11, -.45 * flick, 1.7 * flick, 3 * mass * flick),
        Array.of(.73, .6, .93, .83, .14, .75 * nose, -.41 * breath)
      ]
    };
  }

  if (surface.action === "Roll") {
    const twist = p.ParamRoll;

    const kick = Math.sin(6.1 * t) * (.38 + .62 * twist);

    const ear = Math.cos(4 * t - .7);

    return {
      body: Array.of(12 * twist - 7 * kick, 0, 9 * twist - 13 * kick - 7 * ear - 5, 1 - .048 * twist, 1 + .015 * breath, .43, .53),
      bones: [
        Array.of(.21, .55, .15, .15, .18, -4.5 * kick, -3 * kick, -12 * kick),
        Array.of(.35, .57, .37, .44, .12, 3 * kick, .25 * p.ParamLiftHL, 11 * kick),
        Array.of(.51, .42, .46, .14, .13, 1.9 * kick, .15 * p.ParamLiftFL, -6 * twist),
        Array.of(.72, .41, .92, .88, .16, -2 * twist, -1.5 * ear, -6 * ear, 1.3 * kick)
      ]
    };
  }

  const leap = surface.action === "Run";

  const hop = .86 * p.ParamJump;

  const flight = Math.max(0, -hop / 16);

  const reach = (stage === 0 ? .38 : .65) * p.ParamPitch;

  const tuck = p.ParamBob * (leap ? .86 : .49);

  const ears = p.ParamEarL - .4 * p.ParamSpring;

  const ankle = p.ParamLiftHL;

  const fore = p.ParamLiftFL;

  const backStep = p.ParamStepHL ?? 0;

  const frontStep = p.ParamStepFL ?? 0;

  const pose: IActionPose = {
    body: Array.of(0, hop + tuck, reach, 1 + .055 * flight - .006 * tuck, 1 - .032 * flight - .009 * tuck),
    bones: [
      Array.of(.23, .61, .08, .47, .13, -p.ParamTail, 1.8 * p.ParamTail, 8 * p.ParamTail),
      Array.of(.61, .5, .88, .41, .19, flight, .49 * p.ParamHeadY, .41 * p.ParamAngleZ - .61 * reach),
      Array.of(.63, .27, leap ? .37 : .31, .13, .15, -1.7 * flight, 2 * ears, -(10 + stage) * ears, 1.2 * ears),
      Array.of(.66, .24, leap ? .5 : .6, .05, .102, -3 * flight, 1.1 * p.ParamEarR, 9 * p.ParamEarR)
    ]
  };

  if (leap) {
    pose.feet = [
      Array.of(.088, .31, .53, .159, 9 + backStep, hop - .62 * ankle, .23 * (p.ParamTiltHL ?? 0), 3.5 * flight + .23 * ankle),
      Array.of(.89, .65, .55, .177, frontStep - 12, hop - .42 * fore, .22 * (p.ParamTiltFL ?? 0), -.27 * fore)
    ];
  } else {
    const baby = stage === 0;

    pose.feet = [
      Array.of(baby ? .15 : .079, .26, .64, .12, backStep + 5, hop - .53 * ankle, .18 * (p.ParamTiltHL ?? 0), .18 * ankle),
      Array.of(baby ? .44 : .36, .32, .62, .098, (p.ParamStepHR ?? 0) - 6, hop - 6 - .42 * p.ParamLiftHR, .14 * (p.ParamTiltHR ?? 0)),
      Array.of(baby ? .65 : .72, .62, .6, .12, frontStep, hop - .56 * fore, .16 * (p.ParamTiltFL ?? 0), -.15 * fore),
      Array.of(stage === 2 ? .917 : .798, .728, .57, .096, (p.ParamStepFR ?? 0) - 8, hop - 8 - .65 * p.ParamLiftFR, .15 * (p.ParamTiltFR ?? 0))
    ];
  }

  return pose;
}
