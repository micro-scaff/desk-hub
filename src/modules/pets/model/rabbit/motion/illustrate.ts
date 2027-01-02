/** 糯米的后腿蹬伸、洗脸、鼻尖和长耳惯性。 */
import pin from "../../rig/joints/pin";
import landmarks from "../art/landmarks.json" with {type: "json"};

/**
 * 按后掌蓄力、腰部抬起、前掌探地三个阶段处理跃动，长耳滞后回弹。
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
    ParamRun: hop, ParamStretch: stretch, ParamRest: rest, ParamBreath: breath
  } = p;

  const groom = p.ParamGroom ?? 0;

  const rub = p.ParamRub ?? 0;

  const scratch = Math.abs(p.ParamScratch ?? 0);

  const kick = scratch * (.6 + .4 * rub);

  const jump = p.ParamJump * [
    1,
    .72,
    .92
  ][stage];

  const flight = Math.max(0, -jump / 17) * hop;

  const pitch = .55 * p.ParamPitch + 2.8 * rest - 1.9 * flight;

  const sway = 2.5 * p.ParamSpring + .44 * pitch;

  const tuck = [
    13,
    43,
    12
  ][stage] * rest + (p.ParamRock ?? 0) * .26;

  const alert = (p.ParamNose ?? 0) + .56 * (p.ParamJaw ?? 0);

  const pose: Record<string, number[]> = {
    body: [
      .66 * p.ParamRoll + 1.4 * groom,
      jump + tuck + .68 * p.ParamBob - .9 * breath - 3.3 * hop,
      pitch,
      1 + .008 * breath + .031 * flight + .019 * stretch,
      1 + .015 * breath - .03 * flight - (stage === 1 ? .32 : .21) * rest - .005 * p.ParamBob
    ],
    head: [
      .49 * p.ParamHeadX + 1.9 * p.ParamAngleX + .46 * alert - 2.4 * groom - 4 * rest,
      .42 * p.ParamHeadY + 3.4 * p.ParamFeed + 3.8 * groom + .32 * alert + 1.6 * p.ParamAngleY + (stage === 1 ? 19 : 10) * rest,
      .73 * p.ParamAngleZ + 6.4 * p.ParamAngleY + 2 * groom - .29 * pitch + (stage === 0 ? 3 : 7) * rest
    ],
    EarL: [
      -1.4 * flight,
      1.3 * kick,
      (13 - stage) * p.ParamEarL - (stage === 0 ? 6 : 13) * rest - 4 * flight + sway,
      -2.1 * p.ParamEarL
    ],
    EarR: [
      -2.1 * flight,
      1.5 * rest,
      -11 * p.ParamEarR - (stage === 0 ? 8 : 17) * rest - 5 * flight + .76 * sway,
      1.8 * p.ParamEarR
    ],
    WillowRing: [
      2,
      18,
      .69,
      2,
      1 - p.ParamBallX
    ],
    RingShadow: [
      (198 - 28 * p.ParamBallX) * .06,
      -3,
      .72
    ],
    Tail: [
      .8 * p.ParamTailLag,
      -1.9 * p.ParamTail,
      9 * p.ParamTail + 2.6 * p.ParamTailLag + 3 * flight
    ]
  };

  // 幼兔藏起远侧后掌。成年兔原画伏卧，跟腱与长脚掌的投影更偏水平方向。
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

    const front = id.startsWith("F");

    const side = id.endsWith("L") ? -1 : 1;

    const toe = p[`ParamStep${id}`] ?? 0;

    const lift = p[`ParamLift${id}`] ?? 0;

    const axis = front ? [
      252,
      287,
      318
    ][stage] : [
      124,
      107,
      136
    ][stage];

    const track = axis + side * (front ? 18 : 12);

    const heel = [
      311,
      354,
      321
    ][stage] - (side === 1 ? 11 : 0);

    const wipe = front ? groom * (1 + .23 * rub) : 0;

    const reach = front ? .34 * stretch : 0;

    const flex = lift * (stage === 1 ? .65 : .46);

    const scrape = id === "HL" ? kick : 0;

    const settle = stage === 1 ? (side < 0 ? 369 : 355) : heel;

    const gather = front ? (stage === 0 ? 3 * side : -14) : (stage === 1 ? 13 : 3);

    pose[id] = pin(chain, body, pose.body, scale, [
      gather * rest + hop * (track - chain[2]) * scale + (hop + reach) * toe - wipe * (2 + 2 * side) + 3 * scrape,
      (hop * (heel - chain[3]) + rest * (settle - chain[3])) * scale + jump - flex - 12.4 * wipe - 8.8 * scrape,
      (id === "FR" ? 13 * (hop + rest) : 0) + .24 * (p[`ParamTilt${id}`] ?? 0) + 7.2 * wipe - 9 * scrape,
      (front ? -.21 : .26) * flex + 2.6 * wipe - 2 * scrape - (front ? 3 : -2) * rest
    ]);
  }

  return pose;
}
