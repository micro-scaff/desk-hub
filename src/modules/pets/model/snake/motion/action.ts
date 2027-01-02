/** 青团的沿脊行波、加速游弋、盘旋翻颈和安睡。 */
import type IActionSurface from "../../rig/types/IActionSurface";
import type IActionPose from "../../rig/types/IActionPose";

/**
 * 让吻部的朝向抵消颈部行波的切线角，甩尾晚于腹部转向。
 * @param p 物种动作时钟与桌面路线采样的关节参数。
 * @param stage 幼年、成长、成年分别为 0、1、2。
 * @param surface 本阶段的动作原画、画框和足底轮廓。
 * @returns 原画上的躯干、关节和足端控制量。
 */
export default function action(p: Record<string, number>, stage: number, surface: IActionSurface): IActionPose {
  const breath = p.ParamBreath;

  const t = p.ParamActionTime ?? 0;

  if (surface.action === "Sleep") {
    const sway = Math.sin(1.43 * t - .71);

    return {
      body: Array.of(0, 0, 0, 1 + .006 * breath, 1 + .016 * breath, .527, 1),
      bones: [
        Array.of(.491, .579, .712, .296, .229, .68 * sway, -.84 * breath, .64 * sway),
        Array.of(.562, .819, .182, .874, .163, -.93 * sway, -.34 * breath, .53 * sway),
        Array.of(.547, .689, .881, .602, .129, .59 * breath, -.82 * sway)
      ]
    };
  }

  if (surface.action === "Roll") {
    const turn = p.ParamRest;

    const sway = Math.sin(t * 3.2) * turn;

    const tilt = .37 * p.ParamAngleZ - 5;

    return {
      body: Array.of(1.35 * tilt, 0, 2.2 * tilt - 6.6 * sway, 1 + .031 * turn, 1 - .054 * turn, .487, .59),
      wave: Array.of(t * 3.2, .9 + 1.53 * turn, 1.87, 2.31 * turn),
      bones: [
        Array.of(.397, .657, .585, .336, .171, 4.21 * sway, -2 * turn, -6 * sway, 2.7 * turn),
        Array.of(.588, .391, .821, .245, .204, .17 * p.ParamHeadX, .09 * p.ParamHeadY, -.48 * tilt),
        Array.of(.231, .632, .081, .864, .122, 2.31 * sway, -1.81 * turn, 7.26 * sway)
      ]
    };
  }

  const run = surface.action === "Run";

  const sine = p.ParamWaveSin ?? 0;

  const cosine = p.ParamWaveCos ?? 0;

  const phase = Math.atan2(sine, cosine);

  const drive = Math.hypot(sine, cosine);

  const length = (run ? .725 : .94) + .031 * stage;

  const amplitude = drive * (run ? 6.1 : 4.62);

  const wave = phase + .36 * 2 * Math.PI / length;

  const turn = .41 * p.ParamAngleZ - .74 * amplitude * Math.cos(wave);

  const tongue = p.ParamTongue ?? 0;

  const head = run ? .432 : .178;

  const tail = run ? .461 : .726 + stage * .094;

  const height = run ? 1.39 + .021 * sine : 1 + .009 * cosine;

  return {
    body: Array.of(0, -amplitude * .62, .41 * sine, 1, height, .5, 1),
    wave: Array.of(phase, amplitude, length, (run ? 4.7 : 3.16) * drive),
    bones: [
      Array.of(.672, .542, .852, head, .138, 1.41 * cosine, -.39 * amplitude * Math.sin(wave), turn, -1.9 * sine),
      Array.of(.858, head, .965, head + .132, .067, 2.71 * tongue, .72 * tongue, 1.89 * tongue),
      Array.of(.23, .662, .053, tail, .114, 2.18 * p.ParamTail, -1.37 * p.ParamTail, -6.1 * p.ParamTail, .82 * sine)
    ]
  };
}
