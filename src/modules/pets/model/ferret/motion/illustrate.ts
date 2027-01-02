/** 麦芽钻袋时的弓腰、沿地面探嗅和四爪支撑。 */
import pin from "../../rig/joints/pin";
import landmarks from "../art/landmarks.json" with {type: "json"};

/**
 * 收腹时肩髋先靠近，前掌沿伸展轴探出，较远的一对爪子延后落下。
 * @param p 该物种当前帧的关节、视线和动作参数。
 * @param stage 成长阶段，依次为幼年、成长和成年。
 * @param scale 原画标注坐标到逻辑画布的缩放系数。
 * @returns 躯干、头、耳尾与可见四肢的局部骨链变换。
 */
export default function illustrate(p: Record<string, number>, stage: number, scale: number): Record<string, number[]> {
  const mark = landmarks[stage];

  const {
    ParamBreath: breathe, ParamRun: run, ParamRest: rest, ParamStretch: reach
  } = p;

  const arch = p.ParamArch ?? 0;

  const dive = p.ParamDive ?? 0;

  const tug = p.ParamTwist ?? 0;

  const jump = p.ParamJump * .72;

  // 成年期从坐姿探颈，腰背先压低，肩部追上前脚，再送出下一步。
  const prowl = stage === 2 ? run : 0;

  const tilt = 10 * prowl + .39 * p.ParamPitch + 5 * dive + 3 * rest + 3.8 * p.ParamRoll;

  const length = 1 + .023 * reach + .011 * dive - .041 * arch + .006 * breathe;

  const back = 1 - .125 * prowl + .048 * arch - .072 * reach - .25 * rest - .12 * dive + .013 * breathe;

  const height = [
    8,
    27,
    28
  ][stage] * rest - 4.2 * arch - [
    5,
    .5,
    3
  ][stage] * run;

  const flick = p.ParamTailTip + .4 * p.ParamTailLag;

  const pose: Record<string, number[]> = {
    Shadow: stage === 2 ? [
      14,
      -16
    ] : [],
    body: [
      .84 * (p.ParamFlex ?? 0) + .45 * (p.ParamShift ?? 0) + 2 * dive - 7 * prowl,
      jump + .54 * p.ParamBob + height + (stage === 2 ? 18 : 7) * dive - .65 * breathe,
      tilt,
      length,
      back
    ],
    head: [
      .39 * p.ParamHeadX + 2 * p.ParamAngleX + 1.7 * dive,
      10 * Math.tanh(p.ParamHeadY / 26) + 1.2 * p.ParamAngleY + 15 * rest + 6 * dive + .5 * (p.ParamSniff ?? 0),
      .79 * p.ParamAngleZ + 5 * p.ParamAngleY + 10 * dive + 11 * rest - .23 * tilt - 3 * prowl
    ],
    EarL: [
      -1.2 * p.ParamEarL,
      .5 * arch,
      11 * p.ParamEarL + 2.1 * p.ParamSpring
    ],
    EarR: [
      .7 * p.ParamEarR,
      .7 * arch,
      -8 * p.ParamEarR - 1.2 * p.ParamSpring
    ],

    // 袋底贴近地面，前后片以同一袋口为轴缩放，保留袋口褶皱。
    Bag: [
      192,
      210 + 1.1 * dive,
      .54,
      1
    ],
    BagBack: [
      192,
      188 + 2.2 * dive,
      .54,
      1
    ],
    Tail: [
      1.2 * flick,
      1.6 * p.ParamTail,
      8.8 * p.ParamTail + 3 * flick - 1.7 * arch,
      .8 * p.ParamTail - 2.3 * flick
    ]
  };

  if (stage === 2) {

    // 成年长尾原本贴着地面，弓背与换支撑时尾尖仍贴地拖行。
    pose.Tail = pin(mark.bones.Tail, mark.body, pose.body, scale, [
      4.4 * p.ParamTail + 2 * flick - 11 * prowl,
      jump - 19 * run - Math.abs(flick) * 2.1,
      -2 * flick,
      1.2 * p.ParamTail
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

    const front = id.startsWith("F");

    const side = id.endsWith("L") ? -1 : 1;

    const travel = p[`ParamStep${id}`] ?? 0;

    const lift = p[`ParamLift${id}`] ?? 0;

    const knee = 11 * Math.tanh(lift / 21);

    const x = front ? [
      295,
      302,
      300
    ][stage] + side * 22 : [
      119,
      83,
      165
    ][stage] + side * 23;

    const y = [
      297,
      321,
      345
    ][stage] - (side > 0 ? 8 : 0);

    const grip = (p.ParamFeed + p.ParamPlay) * Number(front);

    const rake = side * 1.1 * grip + .16 * tug * grip;

    if (stage === 0 && id === "FR") {

      // 幼年原画远掌曲在颊边。保持屈腕和抬爪方向，避免支撑时翻转。
      pose.FR = [
        .24 * travel + rake,
        -knee * .59 + .11 * tug + 3 * dive,
        .25 * travel,
        .8 * arch
      ];

      continue;
    }

    const farPaw = stage === 1 && id === "FR";

    const strideWeight = run + (farPaw ? rest : 0);

    const land = (x - limb[2]) * strideWeight * scale;

    const stride = travel * (.31 + .69 * run);

    const fall = (y - limb[3]) * strideWeight * scale;

    const roll = farPaw ? 32 * strideWeight : 0;

    const fold = front ? -2 : (side < 0 ? 9 : 1);

    pose[id] = pin(limb, mark.body, pose.body, scale, [
      land + stride + fold * rest + rake + 4.5 * dive * Number(front),
      jump + fall - knee - grip * (stage === 0 ? 2 : 5) + .13 * tug * side * grip,
      roll + .17 * (p[`ParamTilt${id}`] ?? 0) + 3 * dive * Number(front),
      (front ? -.23 : .36) * knee + 1.4 * arch * (front ? -1 : 1)
    ]);
  }

  return pose;
}
