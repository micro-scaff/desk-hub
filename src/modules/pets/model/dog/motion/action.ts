/** 布丁的四拍跨步、追逐时的悬身、蹬腿翻身和伏睡。 */
import type IActionSurface from "../../rig/types/IActionSurface";
import type IActionPose from "../../rig/types/IActionPose";

/**
 * 垂耳跟随肩峰下沉，翻身时后掌先踢，睡眠时以前掌为固定支撑。
 * @param p 物种动作时钟与桌面路线采样的关节参数。
 * @param stage 幼年、成长、成年分别为 0、1、2。
 * @param surface 本阶段的动作原画、画框和足底轮廓。
 * @returns 原画上的躯干、关节和足端控制量。
 */
export default function action(p: Record<string, number>, stage: number, surface: IActionSurface): IActionPose {
  const young = stage === 0;

  const t = p.ParamActionTime ?? 0;

  const breath = p.ParamBreath;

  if (surface.action === "Sleep") {
    const dream = Math.sin(4.1 * t) * Math.max(0, Math.sin(t * 1.32)) ** 6;

    return {
      body: Array.of(0, 0, 0, 1 + .006 * breath, 1 + .024 * breath, .53, 1),
      bones: [
        Array.of(.34, .61, .39, .12, .28, -.4 * breath, -1.2 * breath),
        Array.of(.59, .38, .73, .76, .21, .28 * dream, .55 * breath, .62 * dream),
        Array.of(.18, .67, .52, .86, .17, 1.6 * dream, -.5 * breath, 1.1 * dream)
      ]
    };
  }

  if (surface.action === "Roll") {
    const side = p.ParamRoll;

    const kick = Math.sin(7 * t) * (.32 + .68 * Math.abs(side));

    const follow = Math.sin(7 * t - 1.3);

    return {
      body: Array.of(14 * side - 2.5 * follow, 0, (young ? 24 : 19) * side - 3.5 * follow, 1 - .038 * side ** 2, 1 + .025 * breath, .48, .55),
      bones: [
        Array.of(.19, .48, .32, .09, .19, 3 * kick, -3 * kick, 11 * kick, -2 * side),
        Array.of(.21, .7, .33, .69, .14, 4.2 * follow, 2 * kick, -7 * kick),
        Array.of(.49, .48, .58, .24, .16, -2 * kick, .32 * p.ParamLiftFR, 8 * side),
        Array.of(.66, .53, .87, .54, .22, -3 * side, -.9 * follow, -5 * side),
        Array.of(.74, .64, .84, .93, .12, .9 * follow, .6 * side, -4 * side)
      ]
    };
  }

  const run = surface.action === "Run";

  const wag = p.ParamTail - .44;

  const lag = p.ParamTailTip + .37 * p.ParamTailLag;

  const flop = p.ParamEarL - .31 * p.ParamSpring;

  const stride = p.ParamStepFL ?? 0;

  const rear = p.ParamStepHL ?? 0;

  const drive = run ? .5 * (p.ParamLiftFL - p.ParamLiftHL) : 0;

  const bound = run ? Math.max(0, -p.ParamBob) : 0;

  const pose: IActionPose = {
    body: Array.of(0, .92 * p.ParamBob - 1.8 * bound, .69 * p.ParamPitch + .11 * drive, 1 + .008 * bound, 1 - .004 * p.ParamBob),
    bones: [
      Array.of(.25, .49, .13, .18, .2, 1.5 * lag, 1.2 * wag, (young ? 14 : 10) * wag + 6 * lag, 1.7 * lag),
      Array.of(.64, .43, .87, .34, .19, .24 * p.ParamHeadY, .48 * (p.ParamHeadY - 3), .54 * p.ParamAngleZ),
      Array.of(.74, .24, run ? .51 : .61, run ? .28 : .52, .13, -2 * flop, 3.1 * flop, (run ? -12 : -7) * flop)
    ]
  };

  // 奔跑画中前掌和后掌分别叠在一起，肘与踝沿各自纵轴屈伸。
  if (run) {
    const fore = p.ParamLiftFL;

    const hind = p.ParamLiftHL;

    pose.feet = [
      Array.of(.07, .29, .59, .17, 13 + rear, -.52 * hind - bound, (p.ParamTiltHL ?? 0) * .16, .27 * hind),
      Array.of(.87, .64, .57, .2, stride - 12, -.41 * fore - bound, (p.ParamTiltFL ?? 0) * .21, -.31 * fore)
    ];
  } else {
    pose.feet = [
      Array.of(.068, .22, .54, .115, rear + 6, -.54 * p.ParamLiftHL, .22 * (p.ParamTiltHL ?? 0), .21 * p.ParamLiftHL),
      Array.of(young ? .31 : .41, .33, .54, .105, (p.ParamStepHR ?? 0) - 5, -6 - .55 * p.ParamLiftHR, .15 * (p.ParamTiltHR ?? 0)),
      Array.of(.66, .64, .48, .125, stride + 4, -.57 * p.ParamLiftFL, .19 * (p.ParamTiltFL ?? 0), -.3 * p.ParamLiftFL),
      Array.of(.94, .74, .57, .112, (p.ParamStepFR ?? 0) - 8, -6 - .61 * p.ParamLiftFR, .18 * (p.ParamTiltFR ?? 0), -.2 * p.ParamLiftFR)
    ];
  }

  return pose;
}
