/** 松子的蓬尾、抛接松果、捧食与弹跳。 */
import pin from "../../rig/joints/pin";
import landmarks from "../art/landmarks.json" with {type: "json"};

/**
 * 幼年与成年期收掌于胸前，少年期向下探爪，尾尖反向移动以平衡腾空重心。
 * @param p 该物种当前帧的关节、视线和动作参数。
 * @param stage 成长阶段，依次为幼年、成长和成年。
 * @param scale 原画标注坐标到逻辑画布的缩放系数。
 * @returns 躯干、头、耳尾与可见四肢的局部骨链变换。
 */
export default function illustrate(p: Record<string, number>, stage: number, scale: number): Record<string, number[]> {
  const mark = landmarks[stage];

  const {
    ParamBreath: breath, ParamStretch: reach, ParamRun: run, ParamRest: rest, ParamTail: tail
  } = p;

  const crouch = stage !== 1;

  const jump = p.ParamJump * [
    .86,
    .54,
    .47
  ][stage];

  const flight = Math.min(1, Math.abs(jump / 15));

  const toss = p.ParamReach * p.ParamPlay;

  const groom = p.ParamGroom ?? 0;

  const stroke = (p.ParamRub ?? 0) * groom;

  const grip = p.ParamFeed - .052 * (p.ParamLowerFood ?? 0);

  const weight = p.ParamBob * .59 - .69 * breath;

  const angle = .46 * p.ParamPitch + (crouch ? 2.2 : 0) * run + 2 * rest + 4.9 * p.ParamRoll;

  const tip = .78 * p.ParamTailTip + .52 * p.ParamTailLag;

  const pendulum = (stage === 0 ? 5.3 : 3.4) * tail + 2.4 * tip;

  // 松果离掌先向侧前方偏移，升到视线侧边后翻转回落，避免经过脸部。
  const hand = [
    170,
    213,
    178
  ][stage];

  const cone = hand + (229 - hand) * p.ParamBallX / 84;

  const elevation = [
    151,
    191,
    141
  ][stage] + jump + weight - p.ParamBallY * (crouch ? .76 : .91);

  const pose: Record<string, number[]> = {
    body: [
      1.4 * p.ParamAngleX - .54 * tail,
      jump + weight + (crouch ? 17 : 31) * rest - 1.9 * run,
      angle,
      1 + .024 * flight + .012 * reach + .009 * breath,
      1 - .018 * flight - .003 * p.ParamBob + .012 * breath - (crouch ? .16 : .29) * rest
    ],
    head: [
      .37 * p.ParamHeadX + 1.2 * p.ParamAngleX - 1.6 * groom,
      .31 * p.ParamHeadY + 1.9 * p.ParamAngleY + 10 * rest + 3.2 * groom + .26 * (p.ParamNose ?? 0),
      .65 * p.ParamAngleZ + 5.3 * p.ParamAngleY - .44 * angle + 4 * rest
    ],
    EarL: [
      -.67 * flight,
      .48 * stroke,
      -9 * p.ParamEarL + 1.8 * p.ParamSpring - 2.6 * flight
    ],
    EarR: [
      -.71 * flight,
      .38 * stroke,
      8.1 * p.ParamEarR + 2 * p.ParamSpring - 3.4 * flight
    ],
    PineCone: [
      cone,
      elevation,
      .72,
      1
    ],
    ConeShadow: [
      cone,
      237,
      .73,
      1
    ],
    Tail: [
      2.1 * tip - 1.7 * toss,
      1.5 * tip + 2.8 * flight,
      pendulum - .81 * angle,
      -2.8 * tip
    ]
  };

  for (const id of [
    "FL",
    "FR",
    "HL",
    "HR"
  ] as const) {
    const chain = mark.bones[id];

    const front = id.startsWith("F");

    const side = id.endsWith("L") ? -1 : 1;

    const step = p[`ParamStep${id}`] ?? 0;

    const lift = p[`ParamLift${id}`] ?? 0;

    const pinch = grip * (.12 * (p.ParamFoodTilt ?? 0) - 1.2 * side);

    const paw = 11.3 * groom + 3 * stroke + 9 * toss + 8.5 * grip;

    if (front && crouch) {

      // 立姿依靠后脚蹬地，小前爪用来覆颊、抛接、保持平衡。
      pose[id] = [
        .27 * step + pinch + 3.2 * toss + 2 * groom,
        6 * run - .27 * lift - paw + 3.2 * reach,
        5 * flight - 3 * grip + side * stroke * 4.8,
        -1.9 * flight - 1.3 * stroke
      ];

      continue;
    }

    const track = front ? 310 + side * 19 : [
      231,
      125,
      236
    ][stage] + side * (crouch ? 28 : 42);

    const ground = [
      350,
      348,
      377
    ][stage] - (side === 1 ? 9 : 0);

    const extend = front ? .25 * reach : .38 * p.ParamPlay;

    const flex = lift * (front ? .38 : .54);

    const land = side < 0 ? 12 : -3;

    const tuck = front ? -6 : (crouch ? -1 : land);

    const settle = stage === 1 && id === "FR" ? rest : 0;

    const roll = stage === 1 && id === "FR" ? 31 * (run + settle) : 0;

    pose[id] = pin(chain, mark.body, pose.body, scale, [
      (track - chain[2]) * scale * (run + settle) + tuck * rest + (run + extend) * step + (front ? pinch - 4.3 * groom : 0),
      (ground - chain[3]) * scale * (run + settle) + jump - flex - (front ? paw : 0),
      roll + .19 * (p[`ParamTilt${id}`] ?? 0) + (front ? 5 * stroke : 0),
      (front ? -.28 : .31) * flex + (front ? -1.8 * stroke : 0)
    ]);
  }

  return pose;
}
