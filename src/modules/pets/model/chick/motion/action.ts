/** 米粒的快踏小跳、翼尖扑动、蹬腿翻肚和蓬羽睡眠。 */
import type IActionSurface from "../../rig/types/IActionSurface";
import type IActionPose from "../../rig/types/IActionPose";

/**
 * 短跗部抬脚收趾，悬空瞬间提升翅根，鸡冠稍晚回落。
 * @param p 物种动作时钟与桌面路线采样的关节参数。
 * @param stage 幼年、成长、成年分别为 0、1、2。
 * @param surface 本阶段的动作原画、画框和足底轮廓。
 * @returns 原画上的躯干、关节和足端控制量。
 */
export default function action(p: Record<string, number>, stage: number, surface: IActionSurface): IActionPose {
  const t = p.ParamActionTime ?? 0;

  const breath = p.ParamBreath;

  if (surface.action === "Sleep") {
    const ruffle = Math.max(0, Math.cos(1.54 * t)) ** 8 * Math.sin(7.9 * t);

    return {
      body: Array.of(0, 0, .29 * breath, 1 + .009 * breath, 1 + .024 * breath, .561, 1),
      bones: [
        Array.of(.69, .378, .787, .589, .142, -ruffle, 1.25 * breath, .87 * ruffle),
        Array.of(.62, .57, .336, .723, .193, .89 * ruffle, -1.23 * breath, 2.28 * ruffle),
        Array.of(.242, .409, .171, .21, .129, 0, -.92 * breath, 1.64 * ruffle)
      ]
    };
  }

  const baby = stage === 0;

  const wing = p.ParamWing ?? 0;

  if (surface.action === "Roll") {
    const spin = p.ParamAngleZ * .63 - 6;

    const kick = Math.sin(t * (baby ? 9.67 : 8.71));

    const flap = (wing - 9) / 14;

    return {
      body: Array.of(1.13 * spin - 3.7 * kick, 0, 2.14 * spin - 5.2 * kick, 1 - .035 * p.ParamRest, 1 + .03 * breath, .458, .54),
      bones: [
        Array.of(.48, .361, .483, .098, .121, -3.2 * kick, -2 * flap, -11.8 * kick),
        Array.of(.361, .457, baby ? .531 : .293, .331, .126, 2.3 * kick, 1.36 * flap, 14 * kick),
        Array.of(.646, .617, .384, .841, .213, 2.1 * flap, 3.1 * kick, 8.2 * flap),
        Array.of(.74, .474, .843, .311, .169, -1.7 * kick, -1.7 * flap, -.31 * spin)
      ]
    };
  }

  const fan = p.ParamFan ?? 0;

  const run = surface.action === "Run";

  const hop = .88 * p.ParamJump;

  const near = p.ParamLiftL ?? 0;

  const far = p.ParamLiftR ?? 0;

  const beat = wing - (run ? 21 : 9);

  const sway = p.ParamShift ?? 0;

  const lean = p.ParamPitch - 3;

  const toe = (p.ParamTiltL ?? 0) + near;

  const crest = baby ? .596 : .797;

  return {
    body: Array.of(.49 * sway, hop + p.ParamBob + 5, .74 * lean, 1 + .007 * sway, 1 - .004 * (hop + p.ParamBob + 6), .47, .657),
    bones: [
      Array.of(.654, .438, .762, .241, .181, -.48 * sway, -.14 * beat, -.67 * lean),
      Array.of(.736, .194, crest, .073, .092, -.18 * lean, .06 * beat, 1.4 * lean),
      Array.of(.494, .436, .195, run ? .376 : .544, .201, -.17 * beat, .23 * fan, .72 * beat + .36 * fan),
      Array.of(.269, .51, .116, baby ? .471 : .264, .131, -sway, 2.1 * p.ParamTail, 7.79 * p.ParamTail)
    ],
    feet: [
      Array.of(run ? .067 : .352, .329, .671, .161, (p.ParamStepL ?? 0) + (run ? 12 : 3), hop - .93 * near, .39 * toe, -.26 * near),
      Array.of(run ? .863 : .798, .568, .632, .189, (p.ParamStepR ?? 0) - 11, hop - 1 - (run ? .91 : 2.4) * far, .34 * (p.ParamTiltR ?? 0) - .79 * far, -.27 * far)
    ]
  };
}
