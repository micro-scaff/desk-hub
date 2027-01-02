/** 青柠走动时交替抓握，振翅时翼腕发力、飞羽和长尾滞后。 */
import step from "../../motion/step";
import type IActionSurface from "../../rig/types/IActionSurface";
import type IActionPose from "../../rig/types/IActionPose";

/**
 * 地面短步与飞行分别取自同一振翅相位，减少离地和落地时的节拍跳动。
 * @param p 物种动作时钟与桌面路线采样的关节参数。
 * @param stage 幼年、成长、成年分别为 0、1、2。
 * @param surface 本阶段的动作原画、画框和足底轮廓。
 * @returns 原画上的躯干、关节和足端控制量。
 */
export default function action(p: Record<string, number>, stage: number, surface: IActionSurface): IActionPose {
  const t = p.ParamActionTime ?? 0;

  const air = p.ParamBreath;

  if (surface.action === "Sleep") {
    const settle = Math.max(0, Math.sin(1.9 * t - 1)) ** 5;

    return {
      body: Array.of(0, 0, 0, 1 + .008 * air, 1 + .017 * air, .68, .953),
      bones: [
        Array.of(.58, .57, .73, .31, .23, -1.6 * settle, -1.5 * air, 1.2 * settle),
        Array.of(.6, .42, .25, .79, .2, -.4 * air, .73 * air, .7 * settle),
        Array.of(.4, .77, .09, .92, .104, 0, .9 * air)
      ]
    };
  }

  const fan = p.ParamFan ?? 0;

  const wing = p.ParamWing ?? 0;

  if (surface.action === "Roll") {
    const side = p.ParamAngleZ / 28;

    const lift = wing / 22;

    const fold = Math.sin(4.8 * t + .18 * stage);

    return {
      body: Array.of(9 * side + 5 * fold, 0, 16 * side + 5 * fan + 7 * fold, 1 + .02 * air, 1 - .06 * lift, .47, .59),
      bones: [
        Array.of(.42, .24, .23, .11, .167, 1.7 * lift, -3 * fold, 9 * fan),
        Array.of(.66, .68, .4, .9, .23, -1.5 * fan, -3 * lift, -7 * fold),
        Array.of(.46, .57, .53, .36, .083, 1.5 * fold, -1.6 * fan, 8 * fold),
        Array.of(.59, .42, .77, .27, .16, .6 * lift, 1.1 * air, 4 * fan)
      ]
    };
  }

  const young = stage === 0;

  const stroke = (wing - 85 * p.ParamRun) / (58 - stage);

  const sweep = (fan + stroke * Math.sin(.63)) / Math.cos(.63);

  const trail = p.ParamTail - .22 * p.ParamTailLag;

  if (surface.action === "Run") {
    const up = (young ? 13 : 16) * stroke;

    // 幼鸟的翼尖在上拍时伸出静态轮廓，预留两侧和头顶的振翅空间。
    const size = young ? .95 : 1;

    return {
      body: Array.of(1.6 * sweep, .82 * p.ParamJump, .53 * (p.ParamPitch - 22), size - .02 * stroke, size + .021 * sweep),
      bones: [
        Array.of(.48, .55, .24, .31, .214, -2.4 * sweep, -.51 * up, 13 * stroke, 2 * sweep),
        Array.of(.32, .42, .061, .096, .24, -4.1 * sweep, -up, 16 * stroke - 6 * sweep, 2.5 * fan),
        Array.of(.74, .41, .936, .187, .114, -3 * stroke, -6 * fan, -18 * stroke),
        Array.of(.63, .53, .82, .42, .154, 1.2 * stroke, -1.6 * sweep, -3.1 * stroke),
        Array.of(.47, .79, .093, .923, .14, trail, 2.5 * fan, 9 * trail, -1.8 * sweep)
      ]
    };
  }

  // 地面改用同一周期内的前、后半拍，藏在腹下的脚先向前回摆。
  const cycle = Math.atan2(sweep, stroke) / (2 * Math.PI);

  const leg = young ? .178 : .151;

  const near = step(cycle, .58, leg);

  const far = step(cycle + .5, .58, leg);

  const plant = near.pressure - far.pressure;

  return {
    body: Array.of(1.15 * plant, -1.9 * sweep ** 2, 2.8 * plant, 1, 1 + .01 * stroke),
    bones: [
      Array.of(.58, .47, .795, .23, .22, 3.2 * sweep, -1.4 * stroke, -3 * plant),
      Array.of(.54, .42, .29, .62, .17, -1.2 * fan, .76 * stroke, 5 * fan),
      Array.of(.36, .61, .08, young ? .79 : .94, .122, .8 * plant, 1.5 * trail, 5 * trail)
    ],
    feet: [
      Array.of(young ? .38 : .59, .49, .704, .134, near.distance, -8.2 * near.lift, 25 * near.tilt),
      Array.of(.814, .714, .55, .126, far.distance - 5, -4 - 10.6 * far.lift, 29 * far.tilt)
    ]
  };
}
