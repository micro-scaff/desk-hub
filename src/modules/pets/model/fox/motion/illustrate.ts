/** 枫叶的斜支撑、低伏扑叶与包身尾巴。 */
import pin from "../../rig/joints/pin";
import landmarks from "../art/landmarks.json" with {type: "json"};

/**
 * 按年龄区分幼狐探身、少年的腾空姿态与成年狐盘在前方的尾巴。
 * @param p 该物种当前帧的关节、视线和动作参数。
 * @param stage 成长阶段，依次为幼年、成长和成年。
 * @param scale 原画标注坐标到逻辑画布的缩放系数。
 * @returns 躯干、头、耳尾与可见四肢的局部骨链变换。
 */
export default function illustrate(p: Record<string, number>, stage: number, scale: number): Record<string, number[]> {
  const {
    body, bones
  } = landmarks[stage];

  const {
    ParamRun: run, ParamRest: rest, ParamFeed: feed, ParamStretch: stretch, ParamBreath: breath
  } = p;

  const jump = p.ParamJump * [
    .76,
    .56,
    .68
  ][stage];

  const load = .42 * p.ParamBob - 1.25 * breath + [
    13,
    51,
    23
  ][stage] * rest;

  // 成年坐姿起步时先抬髋前倾，尾根随髋离地，前脚仍锁定支撑线。
  const rise = stage === 2 ? run : 0;

  const angle = 13 * rise + .42 * p.ParamPitch + 4.4 * rest + 5 * p.ParamRoll + 4 * feed;

  const still = stage === 2;

  const lag = .72 * p.ParamTailTip + .64 * p.ParamTailLag;

  const brush = p.ParamTail + .28 * lag;

  const ears = 1.7 * p.ParamSpring - .2 * p.ParamAngleZ;

  const pose: Record<string, number[]> = {
    Shadow: stage === 2 ? [
      18,
      -23
    ] : [],
    body: [
      (p.ParamShift ?? 0) - (still ? 2 : 0) * run,
      jump + load - (still ? 7.2 : 2) * run,
      angle,
      1 + .018 * stretch + .013 * rest + .006 * breath,
      1 - .095 * rise + .015 * breath - (still ? .23 : .3) * rest
    ],
    head: [
      .42 * p.ParamHeadX + 2.1 * p.ParamAngleX - 7 * rest,
      .29 * p.ParamHeadY + 1.3 * p.ParamAngleY + (stage === 0 ? 16 : 26) * rest + .43 * (p.ParamSniff ?? 0),
      .78 * p.ParamAngleZ + 5.3 * p.ParamAngleY + 16 * rest - .36 * angle - 4 * rise
    ],
    EarL: [
      -.8 * p.ParamEarL,
      1.5 * rest,
      -12 * p.ParamEarL + ears - 7 * rest
    ],
    EarR: [
      1.1 * p.ParamEarR,
      1.8 * rest,
      10 * p.ParamEarR + ears + 4 * rest
    ],
    Leaf: [
      -9,
      32 - 60 * (p.ParamFall ?? 0),
      .72
    ],
    LeafShadow: [
      -9,
      -2,
      .76
    ],
    Tail: [
      2.3 * lag + 14 * rest,
      2.2 * lag + 11 * rest,
      (stage === 0 ? 14 : 7.7) * brush - 7 * run - 11 * rest,
      3.3 * p.ParamTail
    ]
  };

  if (still) {

    // 盘在腿前的成年尾尖以扫动为主，移动时只略微抬起，避免下穿地面。
    pose.Tail = pin(bones.Tail, body, pose.body, scale, [
      5.3 * brush + 3 * rest - 14 * rise,
      jump - 23 * run - 2.2 * Math.abs(brush),
      -2.6 * lag,
      2 * brush
    ]);
  }

  for (const id of [
    "FL",
    "FR",
    "HL",
    "HR"
  ] as const) {
    const chain = bones[id];

    if (!chain) {
      continue;
    }

    const fore = id.startsWith("F");

    const near = id.endsWith("L");

    const track = fore ? [
      266,
      262,
      277
    ][stage] : [
      135,
      115,
      184
    ][stage];

    const gap = fore ? [
      41,
      21,
      15
    ][stage] : [
      19,
      36,
      11
    ][stage];

    const sign = stage !== 0 && fore ? -1 : 1;

    const x = (track + (near ? -gap : gap) * sign - chain[2]) * scale;

    const y = ([
      330,
      365,
      331
    ][stage] - (near ? 0 : 10) - chain[3]) * scale;

    const plant = run + (id === "FL" && stage === 1 ? 1.07 * rest + .64 * (feed + stretch) : 0);

    const sweep = (p[`ParamStep${id}`] ?? 0) * (.29 + .71 * run);

    const lift = p[`ParamLift${id}`] ?? 0;

    const reach = id === (stage === 0 ? "FR" : "FL") ? p.ParamReach : 0;

    const flex = 12 * Math.tanh(lift / 20) + 6 * reach;

    const fold = still && id === "HL" ? .53 : 1;

    const gather = stage === 1 ? {
      FL: -8,
      FR: 5,
      HL: 19,
      HR: -5
    }[id] : (near ? 4 : -4);

    const ground = stage === 1 && !fore ? (near ? 9 : 5) * rest : 0;

    pose[id] = pin(chain, body, pose.body, scale, [
      x * run + sweep + 6.3 * reach + gather * rest,
      jump + ground + y * plant - flex * fold,
      .18 * (p[`ParamTilt${id}`] ?? 0) - 6 * reach,
      (fore ? -.39 : .28) * flex * fold - (fore ? 2.6 : -1.8) * rest
    ]);
  }

  return pose;
}
