/** 星星的抓握步、蹬腿展膜、团尾侧翻和裹膜安睡。 */
import type IActionSurface from "../../rig/types/IActionSurface";
import type IActionPose from "../../rig/types/IActionPose";

/**
 * 起跳后展开腕踝之间的翼膜，着陆时下缘随趾尖回收。
 * @param p 物种动作时钟与桌面路线采样的关节参数。
 * @param stage 幼年、成长、成年分别为 0、1、2。
 * @param surface 本阶段的动作原画、画框和足底轮廓。
 * @returns 原画上的躯干、关节和足端控制量。
 */
export default function action(p: Record<string, number>, stage: number, surface: IActionSurface): IActionPose {
  const breath = p.ParamBreath;

  const t = p.ParamActionTime ?? 0;

  if (surface.action === "Sleep") {
    const twitch = Math.max(0, Math.sin(1.63 * t + .3)) ** 6 * Math.sin(10 * t);

    return {
      body: Array.of(0, 0, -.24 * breath, 1 + .008 * breath, 1 + .018 * breath, .519, 1),
      bones: [
        Array.of(.295, .683, .309, .22, .232, -.71 * breath, -1.34 * breath),
        Array.of(.621, .446, .592, .214, .129, .61 * twitch, -.78 * breath, 4.4 * p.ParamEarL + 2.7 * twitch),
        Array.of(.317, .667, .596, .867, .192, .69 * twitch, -.91 * breath, .57 * breath)
      ]
    };
  }

  const tip = p.ParamTailTip;

  if (surface.action === "Roll") {
    const roll = p.ParamRoll;

    const flutter = Math.sin(8.8 * t) * (.3 + .7 * Math.abs(roll));

    return {
      body: Array.of(14 * roll, 0, 1.56 * p.ParamAngleZ + 4.7 * flutter, 1 - .036 * roll ** 2, 1 + .022 * breath, .49, .55),
      bones: [
        Array.of(.334, .753, .168, .39, .181, -2.7 * roll, 2.1 * tip, 9 * tip, 1.8 * roll),
        Array.of(.383, .58, .39, .312, .101, -1.8 * flutter, .31 * p.ParamLiftHR, -7 * flutter),
        Array.of(.608, .373, .562, .191, .115, 2.1 * roll, .22 * p.ParamLiftFR, 9 * flutter),
        Array.of(.556, .489, .643, .58, .11, -2.9 * roll, -3 * flutter, -7.5 * flutter),
        Array.of(.711, .335, .801, .079, .111, -1.8 * roll, .89 * flutter, -7 * roll)
      ]
    };
  }

  const baby = stage === 0;

  const tail = p.ParamTail;

  const fore = p.ParamStepFL ?? 0;

  const rear = p.ParamStepHL ?? 0;

  if (surface.action === "Run") {
    const glide = p.ParamGlide ?? 0;

    const gust = p.ParamWind ?? 0;

    const hop = .81 * p.ParamJump;

    const fold = 1 - glide;

    const wing = .45 * (p.ParamPitch + 13 * glide);

    return {
      body: Array.of(0, hop + .67 * p.ParamBob, wing, .974 + .045 * glide, .965 + .033 * glide, .521, .564),
      bones: [
        Array.of(.287, .47, .132, .228, .17, -2 * gust, 1.62 * tail, 6 * tail + 5.3 * tip, 2 * tip),
        Array.of(.573, .436, .759, .263, .172, 1.6 * glide, 1.39 * gust, -.46 * wing),
        Array.of(.569, .447, .934, baby ? .435 : .216, .111, -6.1 * fold, 4.3 * fold, 7 * fold + 3.1 * gust),
        Array.of(.32, .529, .239, .466, .119, 4.71 * fold, 4.9 * fold, -9.1 * gust)
      ],
      feet: [
        Array.of(baby ? .151 : .12, .39, .529, .168, 7.4 * fold + rear, hop - .45 * p.ParamLiftHL, 3 * gust, 4.3 * fold),
        Array.of(.803, .628, .491, .177, fore - 8 * fold, hop - .61 * p.ParamLiftFL - 6 * glide, 6 * gust, -3.1 * fold)
      ]
    };
  }

  const feet = [
    Array.of(baby ? .178 : .145, .283, .58, .123, 3 + rear, -.53 * p.ParamLiftHL, -.24 * rear, .25 * p.ParamLiftHL),
    Array.of(.61, .546, .466, .119, fore - 1.4, -.57 * p.ParamLiftFL, -.17 * fore, -.23 * p.ParamLiftFL),
    Array.of(.887, .666, .51, .133, (p.ParamStepFR ?? 0) - 6, -9 - .54 * p.ParamLiftFR)
  ];

  if (!baby) {
    feet.push(Array.of(.441, .387, .612, .094, p.ParamStepHR ?? 0, -6 - .41 * p.ParamLiftHR));
  }

  return {
    body: Array.of(0, p.ParamBob, .72 * p.ParamPitch, 1, 1 - .006 * p.ParamBob),
    bones: [
      Array.of(.242, .617, .089, .247, .15, tail, -tip, 4.7 * tail + 4.1 * tip, -2.1 * tail),
      Array.of(.57, .421, .749, .321, .192, .13 * fore, .53 * p.ParamHeadY, -.61 * p.ParamPitch),
      Array.of(.569, .371, .5, .225, .105, p.ParamEarL, 2.1 * p.ParamEarL, 10 * p.ParamEarL)
    ],
    feet
  };
}
