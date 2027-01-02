/** 蛋黄的蹼掌换重、摇尾和扁喙扫食。 */
import pin from "../../rig/joints/pin";
import landmarks from "../art/landmarks.json" with { type: "json" };

/**
 * 腿根带动身躯侧摆，蹼掌离地后才翻转，收腹时把翼尖贴回背部。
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
    ParamRest: tuck, ParamBreath: breath, ParamRun: walk
  } = p;

  const roll = p.ParamShift ?? 0;

  const fan = p.ParamFan ?? 0;

  const wing = p.ParamWing ?? 0;

  const dabble = p.ParamFeed * Math.max(0, p.ParamAngleY);

  const direction = stage === 2 ? -1 : 1;

  const jump = .88 * p.ParamJump;

  // 成鸭回眸，喙和头的下探方向与幼鸭相反。
  const pitch = .62 * p.ParamPitch + direction * dabble * 4.5;

  const body = [
    roll * (.76 - .12 * stage) - 1.4 * direction * dabble,
    jump + .53 * p.ParamBob + (4 + 1.8 * stage) * tuck + 3 * dabble,
    pitch,
    1 + .014 * breath + .036 * tuck,
    1 + .019 * breath - .062 * tuck + .018 * walk
  ];

  const open = wing * (.34 - .08 * stage);

  const neckX = .23 * p.ParamHeadX - .36 * roll + .72 * p.ParamAngleX;

  const neckY = (stage === 0 ? .24 : .19) * p.ParamHeadY - .78 * (p.ParamPlume ?? 0);

  const nod = .61 * p.ParamAngleZ - .35 * pitch + direction * (17 * dabble + 6.5 * p.ParamAngleY);

  const result: Record<string, number[]> = {
    body,
    head: [
      neckX,
      neckY,
      nod
    ],
    Neck: [
      neckX,
      neckY,
      0,
      -.12 * nod
    ],
    WingL: [
      -1.1 * p.ParamReach,
      -.11 * fan,
      open + .34 * fan + p.ParamReach * 6,
      .12 * fan
    ],
    WingR: [
      .1 * wing,
      -.14 * fan,
      -open + .23 * fan,
      -.068 * fan
    ],
    Tail: [
      -.36 * roll,
      -1.4 * p.ParamTailLag,
      (10 - stage) * p.ParamTail - .5 * pitch,
      .8 * p.ParamTailLag
    ]
  };

  for (const side of [
    "L",
    "R"
  ] as const) {
    const id = side === "L" ? "FootL" : "FootR";

    const lift = (p[`ParamLift${side}`] ?? 0) * (stage === 0 ? .57 : .85);

    const tilt = p[`ParamTilt${side}`] ?? 0;

    const heel = side === "R" && stage === 1;

    const place = heel ? Math.min(1, walk + tuck + p.ParamFeed) : 0;

    const foot = pin(bones[id], center, body, scale, [
      (p[`ParamStep${side}`] ?? 0) - 13 * place,
      jump + 15 * scale * place - lift,
      0,
      -(.21 * lift + 1.9 * tuck)
    ]);

    // 成长期原画的远蹼处于仰趾摆动相，着地时把宽蹼压平。
    foot[4] = .67 * tilt + Math.max(0, 39 * place - 3.1 * lift);
    result[id] = foot;
  }

  return result;
}
