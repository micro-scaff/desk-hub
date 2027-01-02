/** 团子的宽掌负重、小臂环抱、错相移重及环尾摆动。 */
import pin from "../../rig/joints/pin";
import landmarks from "../art/landmarks.json" with {type: "json"};

/**
 * 成长期的右前爪从颊边绕肩落地，支撑时随路线锁定，收爪后回到环抱姿态。
 * @param p 该物种当前帧的关节、视线和动作参数。
 * @param stage 成长阶段，依次为幼年、成长和成年。
 * @param scale 原画标注坐标到逻辑画布的缩放系数。
 * @returns 躯干、头、耳尾与可见四肢的局部骨链变换。
 */
export default function illustrate(p: Record<string, number>, stage: number, scale: number): Record<string, number[]> {
  const mark = landmarks[stage];

  const {
    ParamRun: run, ParamRest: rest, ParamStretch: bow, ParamBreath: breath
  } = p;

  const hug = p.ParamHug ?? 0;

  const raised = p.ParamRaise ?? 0;

  const twist = p.ParamTwist ?? 0;

  const lean = p.ParamLean ?? 0;

  const shift = p.ParamShift ?? 0;

  const lag = .61 * p.ParamTailTip + .47 * p.ParamTailLag;

  const jump = p.ParamJump * .76;

  const sink = [
    10,
    18,
    29
  ][stage] * rest - [
    3,
    4,
    .9
  ][stage] * run;

  // 举爪的少年从坐姿前倾，前臂按步相向下探，环尾作反向平衡。
  const leanIn = stage === 1 ? run : 0;

  const turn = 10 * leanIn + .43 * p.ParamPitch + 4.8 * rest + 5.5 * p.ParamRoll;

  const pose: Record<string, number[]> = {
    Shadow: stage === 2 ? [
      12,
      -32
    ] : [],
    body: [
      .93 * shift - .84 * raised + 1.4 * lean,
      sink + jump + .51 * p.ParamBob - .88 * breath - 1.8 * raised,
      turn,
      1 + .009 * breath + .015 * rest + .021 * bow,
      1 - .08 * leanIn + .012 * breath - .21 * rest - .03 * bow + .012 * raised
    ],
    head: [
      .41 * p.ParamHeadX + 1.65 * p.ParamAngleX - .43 * shift,
      .27 * p.ParamHeadY + 13 * rest + 2.4 * p.ParamAngleY + .34 * (p.ParamSniff ?? 0),
      .68 * p.ParamAngleZ - .44 * turn + 6 * p.ParamAngleY + 7 * rest + 2.9 * hug
    ],
    EarL: [
      0,
      1.3 * hug,
      (stage === 1 ? 6.5 : 11.2) * p.ParamEarL - .13 * p.ParamAngleZ + 2.7 * p.ParamSpring
    ],
    EarR: [
      0,
      .9 * hug,
      -9.8 * p.ParamEarR - .19 * p.ParamAngleZ + 2.2 * p.ParamSpring
    ],
    Plush: [
      [
        158,
        189,
        197
      ][stage] + 5 * lean,
      (stage === 2 ? 183 : 205) - (stage === 1 ? 49 : 25) * hug,
      .72,
      1
    ],
    Tail: [
      2.1 * lag - shift,
      2.4 * lag,
      (stage === 0 ? 11 : 5) * p.ParamTail + 2.6 * lag,
      -1.8 * lag
    ]
  };

  if (stage === 2) {

    // 前景的大尾盖住近侧后掌，尾尖沿外侧扫过，腿在其后独立着地。
    pose.Tail = pin(mark.bones.Tail, mark.body, pose.body, scale, [
      7 * p.ParamTail + 2 * lag - 1.3 * shift,
      jump - 13 * run - 2 * Math.abs(lag),
      1.7 * lag,
      -3.5 * p.ParamTail
    ]);
  }

  for (const id of [
    "FL",
    "FR",
    "HL",
    "HR"
  ] as const) {
    const limb = mark.bones[id];

    if (!limb) {
      continue;
    }

    const fore = id.startsWith("F");

    const side = id.endsWith("L") ? -1 : 1;

    const step = p[`ParamStep${id}`] ?? 0;

    const lift = p[`ParamLift${id}`] ?? 0;

    const heel = p[`ParamPressure${id}`] ?? 0;

    const track = id === "HR" && stage === 1 ? 260 : (fore ? [
      254,
      252,
      293
    ][stage] + side * (stage === 0 ? 55 : 18) : [
      81,
      178,
      174
    ][stage] + 24 * side);

    const foot = [
      309,
      364,
      310
    ][stage] - (side > 0 ? 10 : 0);

    const curl = 14 * Math.tanh(lift / 28);

    const hold = fore ? hug * 8 + .42 * (17 * p.ParamFeed - (p.ParamLower ?? 0)) : 0;

    const paw = id === "FR" ? 8 * raised : 0;

    if (id === "FR" && stage === 1) {
      const forward = pin(limb, mark.body, pose.body, scale, [
        (308 - limb[2]) * scale + step,
        (350 - limb[3]) * scale - .65 * lift,
        90,
        -1.5 * heel - 2 * curl,
        96
      ]);

      const pawUp = [
        2.8 * raised + .13 * twist - 4.4 * hug + .2 * step,
        -5.6 * raised + 10.3 * hug - .23 * lift + 7.5 * rest + .31 * (p.ParamLower ?? 0),
        6 * raised - 3.4 * hug + .24 * twist,
        1.8 * lean,
        0
      ];

      pose.FR = forward.map((value, index) => {
        return pawUp[index] + (value - pawUp[index]) * leanIn;
      });
      pose.FR.push(leanIn);
    } else {
      pose[id] = pin(limb, mark.body, pose.body, scale, [
        (track - limb[2]) * scale * run + step * (.27 + .73 * run) - .51 * side * hold,
        jump + (foot - limb[3]) * scale * run - curl - hold - paw,
        .17 * (p[`ParamTilt${id}`] ?? 0) + .31 * twist * Number(fore),
        (fore ? -.22 : .29) * curl + side * heel
      ]);
    }
  }

  return pose;
}
