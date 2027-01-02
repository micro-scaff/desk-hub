/** 米粒以快速蹬跳、探头啄食及肩翅抖动表现轻盈重心。 */
import pin from "../../rig/joints/pin";
import landmarks from "../art/landmarks.json" with { type: "json" };

/**
 * 较短的幼爪只在蹬起后屈腕，丰厚尾羽随落地回摆。
 * @param p 物种时钟采样及交互叠加后的关节参数。
 * @param stage 年龄序号，依次为幼年、成长和成年。
 * @param scale 标注坐标到 256 逻辑画布的比例。
 * @returns 各关节的位移、转角、弯曲量及躯干缩放。
 */
export default function illustrate(p: Record<string, number>, stage: number, scale: number): Record<string, number[]> {
  const {
    body: center, bones
  } = landmarks[stage];

  const {
    ParamBreath: air, ParamRest: sit, ParamRun: run
  } = p;

  const flap = p.ParamWing ?? 0;

  const ripple = p.ParamFan ?? 0;

  const peck = p.ParamFeed * Math.max(0, p.ParamAngleY);

  const hop = .81 * p.ParamJump;

  const compress = stage === 0 ? .36 : 1;

  const crest = (p.ParamPlume ?? 0) * (.72 + .32 * stage);

  const body = [
    (p.ParamShift ?? 0) - 2 * peck,
    hop + .59 * p.ParamBob + (6 + 2 * stage) * sit + 3.2 * peck,
    .61 * p.ParamPitch + 6.7 * peck,
    1 + .015 * air + .04 * sit,
    1 + .017 * air - .062 * sit + .024 * run
  ];

  const nod = .57 * p.ParamAngleZ + 7 * p.ParamAngleY + 16 * peck - .25 * p.ParamPitch;

  const fold = stage === 2 ? .14 : .4 - .05 * stage;

  const result: Record<string, number[]> = {
    body,
    head: [
      .24 * p.ParamHeadX + 1.3 * p.ParamAngleX - 2.8 * peck - (stage === 0 ? .24 * nod : 0),
      (stage === 0 ? .14 : .28) * p.ParamHeadY + .7 * crest + 1.8 * peck,
      nod
    ],
    WingL: [
      -.12 * ripple,
      -.12 * flap,
      fold * flap + .34 * ripple,
      .08 * ripple
    ],
    WingR: [
      0,
      -.078 * flap,
      -.39 * flap + .44 * ripple,
      -.08 * ripple
    ],
    Tail: [
      0,
      .9 * p.ParamTailLag,
      6 * p.ParamTail + 2 * peck - .17 * p.ParamPitch,
      .4 * ripple
    ]
  };

  for (const side of [
    "L",
    "R"
  ] as const) {
    const id = side === "L" ? "FootL" : "FootR";

    const lift = (p[`ParamLift${side}`] ?? 0) * (.62 + .15 * stage);

    const tilt = p[`ParamTilt${side}`] ?? 0;

    // 少年期前脚原图停在半空，进入迈步时足底先与后脚对齐。
    const wide = stage === 1 && side === "R";

    const plant = wide ? Math.min(1, run + sit + p.ParamFeed) : 0;

    const floor = (bones.FootL[3] - bones.FootR[3] - 8) * plant * scale;

    const foot = pin(bones[id], center, body, scale, [
      (p[`ParamStep${side}`] ?? 0) - 10 * plant,
      hop + floor - lift,
      0,
      -compress * (.22 * lift + 3.4 * sit)
    ]);

    foot[4] = .67 * tilt - .5 * hop;
    result[id] = foot;
  }

  return result;
}
