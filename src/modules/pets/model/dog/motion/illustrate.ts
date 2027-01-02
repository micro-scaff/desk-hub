/** 布丁的垂耳、肩胛、前后爪支点和羽状尾随动。 */
import pin from "../../rig/joints/pin";
import landmarks from "../art/landmarks.json" with {type: "json"};

/**
 * 奶犬从贴地伏姿抬胸，少年犬先放下悬爪，成年犬收后脚接住腾跃。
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
    ParamBreath: breath, ParamRest: rest, ParamRun: run, ParamStretch: bow, ParamFeed: feed, ParamTail: wag
  } = p;

  const jump = p.ParamJump * (stage === 0 ? .88 : .77);

  const sink = [
    15,
    52,
    48
  ][stage] * rest;

  const bend = (.41 * p.ParamPitch + 5 * p.ParamRoll) * (1 - .85 * rest) + 4 * feed + 3.8 * rest;

  const hold = 1 - p.ParamBallX;

  const offset = [
    .13,
    .32,
    .29
  ][stage] * p.ParamHeadY - 6 * rest;

  const ear = 4.8 * p.ParamSpring - .13 * p.ParamAngleZ;

  const lag = p.ParamTailTip + .67 * p.ParamTailLag;

  const pose: Record<string, number[]> = {
    body: [
      -.9 * p.ParamAngleX - 2.3 * bow + 2 * rest,
      jump + sink - [
        5.6,
        1.7,
        1.2
      ][stage] * run + .64 * p.ParamBob - .77 * breath,
      bend,
      1 + .006 * breath + .024 * bow + .012 * rest,
      1 + .013 * breath - .31 * rest - .038 * bow
    ],
    head: [
      .37 * p.ParamHeadX + 1.4 * p.ParamAngleX - 4 * run - 9 * rest,
      13 * Math.tanh((offset + 2 * p.ParamAngleY) / 13) + (stage === 0 ? 5 : 14) * rest,
      (.67 - .36 * rest) * p.ParamAngleZ + (stage === 0 ? 5 : 12) * rest + 8 * p.ParamAngleY + 4 * feed - .25 * bend
    ],
    EarL: [
      -1.4 * p.ParamEarL,
      1.6 * p.ParamEarL,
      ear + 9 * p.ParamEarL,
      1.3 * p.ParamEarL
    ],
    EarR: [
      1.2 * p.ParamEarR,
      1.8 * p.ParamEarR,
      ear - 8 * p.ParamEarR,
      -.9 * p.ParamEarR
    ],

    // 飞盘弹起后用同一条抛物线过渡到真实唇缘，甩头时始终贴合嘴巴。
    Disc: [
      4,
      5.4,
      .68,
      2,
      hold
    ],
    BallShadow: [
      -2,
      -2,
      .68
    ],
    Tail: [
      3.1 * lag + 1.8 * rest,
      2.1 * lag + (stage === 1 ? 14 : 6) * rest,
      (18 - 2 * stage) * wag + 5.2 * lag - 6 * rest,
      -2.8 * wag
    ]
  };

  // 少年犬原画的右前掌悬空。把掌底送回同侧支撑线后再抬腕，避免整步悬浮。
  for (const id of [
    "FL",
    "FR",
    "HL",
    "HR"
  ] as const) {
    const chain = bones[id];

    const fore = id.startsWith("F");

    const left = id.endsWith("L");

    const shift = p[`ParamStep${id}`] ?? 0;

    const lift = p[`ParamLift${id}`] ?? 0;

    const pressure = p[`ParamPressure${id}`] ?? 0;

    const toe = p[`ParamTilt${id}`] ?? 0;

    const stride = run * (fore ? [
      267,
      289,
      287
    ] : [
      81,
      105,
      119
    ])[stage];

    const gap = fore ? [
      48,
      21,
      16
    ][stage] : [
      24,
      34,
      26
    ][stage];

    const side = stage === 2 && fore ? -1 : 1;

    const settle = (stride + run * ((left ? -1 : 1) * side * gap - chain[2])) * scale;

    const drop = ([
      331,
      366,
      351
    ][stage] - (left ? 0 : 10) - chain[3]) * scale;

    const footfall = stage === 1 && id === "FR" ? run + .97 * rest + .62 * (bow + feed) : run;

    const height = (stage === 0 ? 9 : 16) + (fore ? 4 : 0);

    const flight = height * Math.tanh(lift / (height * 1.5));

    const fold = fore ? (stage === 0 ? 12 : 6) * (left ? 1 : -1) : (left ? 13 : -3);

    const draw = fold * rest + shift * (.21 + .79 * run - .17 * rest);

    const floor = stage === 1 && !fore ? (left ? 11 : 8) * rest : 0;

    pose[id] = pin(chain, body, pose.body, scale, [
      settle + draw,
      jump + drop * footfall - flight + floor,
      .18 * toe,
      (fore ? -.26 : .32) * flight - pressure * (fore ? 1.1 : -1) - (fore ? 3.3 : -1.7) * rest
    ]);
  }

  return pose;
}
