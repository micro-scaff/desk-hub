/** 青团三龄原画的头颈、探信、盘身和尾尖骨链，按游走节奏和睡姿分别驱动。 */
import type IActionSurface from "../../rig/types/IActionSurface";
import type IActionPose from "../../rig/types/IActionPose";

// 幼蛇缩在盘身里，成长阶段舒展成连续的 S 形，成年以直立的颈部引导盘身移动。
const reachByAge = Array.of(.52, 1, .72);

const lengthByAge = Array.of(1.26, .95, 1.14);

// 依次为幼年、成长、成年，每龄先慢行后加速。每条骨链记录根、末端和按画宽归一的半径。
const guides = [
  {
    head: Array.of(.531, .608, .589, .304, .351),
    tongue: Array.of(.663, .477, .762, .552, .06),
    spine: Array.of(.151, .541, .469, .763, .175),
    tail: Array.of(.392, .907, .094, .949, .103)
  },
  {
    head: Array.of(.511, .606, .714, .289, .28),
    tongue: Array.of(.848, .399, .946, .479, .05),
    spine: Array.of(.236, .575, .516, .784, .157),
    tail: Array.of(.296, .902, .073, .951, .088)
  },
  {
    head: Array.of(.661, .358, .773, .154, .182),
    tongue: Array.of(.893, .191, .977, .225, .051),
    spine: Array.of(.178, .65, .4, .568, .157),
    tail: Array.of(.231, .849, .072, .971, .091)
  },
  {
    head: Array.of(.658, .356, .815, .152, .169),
    tongue: Array.of(.901, .204, .986, .26, .046),
    spine: Array.of(.119, .55, .298, .39, .137),
    tail: Array.of(.221, .82, .089, .961, .085)
  },
  {
    head: Array.of(.549, .329, .721, .1, .2),
    tongue: Array.of(.826, .144, .893, .19, .041),
    spine: Array.of(.669, .617, .547, .259, .157),
    tail: Array.of(.209, .902, .057, .984, .078)
  },
  {
    head: Array.of(.548, .343, .816, .103, .186),
    tongue: Array.of(.905, .142, .985, .187, .043),
    spine: Array.of(.58, .572, .533, .28, .132),
    tail: Array.of(.212, .901, .084, .978, .072)
  }
];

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

  const guide = guides[2 * stage + Number(run)];

  const reach = reachByAge[stage] * (run ? 1.36 : 1);

  const length = lengthByAge[stage] * (run ? .88 : 1);

  const amplitude = 1.94 * drive * reach;

  const wave = phase + (guide.head[2] - .5) * 2 * Math.PI / length;

  const slope = amplitude * Math.cos(wave) * 360 / (length * surface.box[2]);

  const turn = .23 * p.ParamAngleZ - .56 * slope;

  const tongue = p.ParamTongue ?? 0;

  const follow = p.ParamTail + .38 * p.ParamTailLag;

  return {
    body: Array.of(0, -.36 * amplitude, .24 * sine, 1, 1, .5, 1),
    wave: Array.of(phase, amplitude, length, 1.62 * reach * drive),
    bones: [
      Array.of(...guide.head, 2.6 * reach * cosine, -.62 * amplitude * Math.sin(wave), turn, -1.55 * reach * sine),
      Array.of(...guide.tongue, 3.1 * tongue, 1.24 * tongue, 2.9 * tongue, -.58 * tongue),
      Array.of(...guide.spine, -2.45 * reach * sine, .83 * amplitude * cosine, -.67 * cosine, 1.3 * reach * sine),
      Array.of(...guide.tail, 2.11 * follow, -.83 * follow, 3.61 * follow, .86 * sine)
    ]
  };
}
