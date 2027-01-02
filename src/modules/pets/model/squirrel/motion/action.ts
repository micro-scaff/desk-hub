/** 松子的弹簧后肢、舒展跃步、抱尾和侧翻。 */
import type IActionSurface from "../../rig/types/IActionSurface";
import type IActionPose from "../../rig/types/IActionPose";

/**
 * 从后踝蹬地到肩带接重，躯干俯仰与宽尾形成相反力矩。
 * @param p 物种动作时钟与桌面路线采样的关节参数。
 * @param stage 幼年、成长、成年分别为 0、1、2。
 * @param surface 本阶段的动作原画、画框和足底轮廓。
 * @returns 原画上的躯干、关节和足端控制量。
 */
export default function action(p: Record<string, number>, stage: number, surface: IActionSurface): IActionPose {
  const t = p.ParamActionTime ?? 0;

  const breath = p.ParamBreath;

  const baby = stage === 0;

  const tip = p.ParamTailTip;

  const root = p.ParamTail;

  if (surface.action === "Sleep") {
    const dream = Math.max(0, Math.sin(t * 1.18 + .2)) ** 7 * Math.cos(7 * t);

    return {
      body: Array.of(0, 0, -.14 * breath, 1 + .011 * breath, 1 + .016 * breath, .5, 1),
      bones: [
        Array.of(.23, .36, .13, .64, .198, -breath, .63 * breath),
        Array.of(.13, .62, .77, .84, .237, .74 * dream, -breath, 1.6 * root, -1.2 * breath),
        Array.of(.69, .32, .74, .1, .108, .6 * dream, -.6 * breath, 3.4 * dream),
        Array.of(.72, .45, .89, .59, .162, 0, .58 * breath, -.63 * dream)
      ]
    };
  }

  if (surface.action === "Roll") {
    const roll = p.ParamRoll;

    const toes = Math.sin(7 * t - .4);

    const chin = .5 * roll + .5 * Math.sin(4 * t);

    return {
      body: Array.of(14 * roll + 2.4 * toes, 0, (baby ? 26 : 21) * roll + 5 * toes, 1 - .032 * roll ** 2, 1 + .012 * breath, .55, .59),
      bones: [
        Array.of(.34, .75, .21, .19, .204, 1.2 * root, 1.9 * tip, -5.5 * roll + 4 * root, 2 * tip),
        Array.of(.39, .6, .49, .31, .111, -3 * roll, -3 * toes, 11 * toes),
        Array.of(.48, .74, .57, .61, .104, 3 * toes, .26 * p.ParamLiftHL, -8 * toes),
        Array.of(.68, .61, .68, .48, .127, 2 * chin, .24 * p.ParamLiftFL, 8 * chin),
        Array.of(.71, .4, .8, .24, .188, -1.8 * chin, 1.3 * toes, -6 * chin)
      ]
    };
  }

  const run = surface.action === "Run";

  const hop = .86 * p.ParamJump;

  const stretch = -hop / 23;

  const squat = .61 * p.ParamBob;

  const fore = p.ParamStepFL ?? 0;

  const rear = p.ParamStepHL ?? 0;

  const tail = 4.3 * root + 5.1 * tip - .47 * p.ParamPitch;

  return {
    body: Array.of(0, hop + squat, .73 * p.ParamPitch, 1 + .037 * stretch, 1 - .013 * squat, .53, .58),
    bones: [
      Array.of(.38, .61, .28, run ? .39 : .23, .18, -1.4 * stretch, -2.2 * root, tail, -2 * tip),
      Array.of(.27, .32, .067, run ? .31 : .41, .141, -tip, 2.4 * tip, 6 * tip),
      Array.of(.65, .48, .837, .31, .168, 1.7 * stretch, .36 * p.ParamHeadY, -.48 * p.ParamPitch),
      Array.of(.71, .26, .62, .098, .086, -stretch, p.ParamEarL, 14 * p.ParamEarL)
    ],
    feet: run ? [
      Array.of(baby ? .301 : .175, .43, .56, .167, 5 + rear, hop - .58 * p.ParamLiftHL, .31 * (p.ParamTiltHL ?? 0), .29 * p.ParamLiftHL),
      Array.of(.87, .69, .53, .179, fore - 9, hop - .61 * p.ParamLiftFL, -.32 * fore, -.31 * p.ParamLiftFL)
    ] : [
      Array.of(baby ? .305 : .13, .29, .59, .124, rear + 3, hop - .58 * p.ParamLiftHL, .27 * rear, .25 * p.ParamLiftHL),
      Array.of(.5, .419, .62, .104, (p.ParamStepHR ?? 0) - 5, hop - 6 - .51 * p.ParamLiftHR),
      Array.of(baby ? .71 : .79, .64, .53, .119, fore - 4, hop - .46 * p.ParamLiftFL, -.21 * fore, -.29 * p.ParamLiftFL),
      Array.of(.89, .77, .51, .106, (p.ParamStepFR ?? 0) - 3, hop - 10 - .57 * p.ParamLiftFR)
    ]
  };
}
