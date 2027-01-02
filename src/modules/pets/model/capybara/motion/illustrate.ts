/** 柚子的重心前送、肩背缓落、头颈惯性与泡澡。 */
import marks from "../art/landmarks.json" with {type: "json"};
import pin from "../../rig/joints/pin";

/**
 * 轻抬宽大的头部，成长期高举的远掌先落稳，幼年曲起的近掌随肩向前探。
 * @param p 当前物种独立时钟输出的动作参数。
 * @param stage 幼年、成长、成年对应的序号。
 * @param scale 原画标注转换为逻辑像素的比例。
 * @returns 躯干、头颈和附肢在本帧的关节控制值。
 */
export default function illustrate(p: Record<string, number>, stage: number, scale: number): Record<string, number[]> {
  const mark = marks[stage];

  const {
    ParamRest: rest, ParamRun: run, ParamBreath: air, ParamPlay: soak
  } = p;

  const lying = stage === 0;

  const stride = stage === 1;

  const reach = p.ParamReach;

  const chew = p.ParamMouthOpenY;

  const nod = p.ParamSniff ?? 0;

  const roll = rest * p.ParamPitch;

  const rise = run * (lying ? 9 : 4);

  const lie = (lying ? 4 : (stride ? 17 : 13)) * rest;

  const weight = lie + 4.5 * reach + 4 * soak - rise + .68 * p.ParamBob - .74 * air;

  const pitch = .59 * p.ParamPitch + 1.8 * run + 1.2 * reach;

  const body = [
    2 * run + 2.5 * reach - 2 * rest,
    weight,
    pitch,
    1 + .008 * air + .03 * reach + .024 * rest,
    1 + .013 * air - .009 * lie - .033 * reach - .04 * soak
  ];

  const drop = (stride ? .38 : .14) * p.ParamHeadY + .6 * nod + 1.8 * chew;

  const tip = (stride ? .64 : (lying ? .18 : .34)) * p.ParamAngleZ - .39 * pitch + 2 * p.ParamAngleY;

  const face = [
    (stride ? .49 : .24) * p.ParamHeadX + 2.5 * p.ParamAngleX - 2 * rest,
    drop - .45 * air + 1.5 * soak,
    tip
  ];

  const pieces: Record<string, number[]> = {
    body,
    head: face,
    front: [
      p.ParamPawFrontHL > .05 ? 3 : (p.ParamPawFrontFR > .05 ? 2 : Number(p.ParamPawFrontFL > .05))
    ],
    EarL: [
      .7 * p.ParamSpring,
      1.5 * p.ParamEarL,
      -12 * p.ParamEarL - 3.5 * p.ParamSpring
    ],
    EarR: [
      -.8 * p.ParamSpring,
      1.1 * p.ParamEarR,
      12 * p.ParamEarR + 2.7 * p.ParamSpring
    ]
  };

  if (soak > 0) {

    // 柚子压住两耳之间的毛尖。头部轻摆时果实也随额头做圆弧运动。
    const turn = (pitch + tip) * Math.PI / 180;

    const top = lying ? 109 : (stride ? 58 : 35);

    const x = (lying ? 159 : (stride ? 161 : 173)) + face[0] + body[0] + 43 * turn;

    const y = top + face[1] + weight + 21 * turn - (stage === 2 ? 10 : 12);

    pieces.Yuzu = [
      x,
      Math.max(18, y),
      .72,
      1
    ];

    if (lying) {
      pieces.Tub = [
        3,
        0,
        1.04
      ];
      pieces.Foam = [
        3,
        0,
        1.04
      ];
    }
  }

  // 侧面水豚只有一只明眼，装睡时把偷看绑定到它。
  if (stage !== 0) {
    pieces.eyes = [
      Math.max(p.ParamEyeLOpen, p.ParamEyeROpen * rest)
    ];
  }

  for (const [
    id,
    bone
  ] of Object.entries(mark.bones)) {
    if (!(/^[FH][LR]$/u).test(id)) {
      continue;
    }

    const x = p[`ParamStep${id}`] ?? 0;

    const up = p[`ParamLift${id}`] ?? 0;

    const rollFoot = p[`ParamTilt${id}`] ?? 0;

    if (lying && id === "FL") {
      pieces[id] = [
        .21 * x + 5 * run + 5 * reach - 2 * soak,
        -.09 * up + 5 * run + face[1] * .44,
        6 * run + .24 * rollFoot
      ];

      continue;
    }

    const front = id[0] === "F";

    const claw = p[`ParamPawFront${id}`] ?? 0;

    const pressure = p[`ParamPressure${id}`] ?? 0;

    const fold = stride && id === "FR" ? 26 * scale * (run + rest) : 0;

    const contact = (1 - .52 * claw) * (lying ? .29 : .66);

    const compression = front ? -1 : 1;

    const travel = x * (.48 + .52 * run) + (front ? 8 : -3) * reach;

    const toe = travel + compression * 4 * rest + .24 * roll + (front ? -10 : 12) * soak;

    pieces[id] = pin(bone, mark.body, body, scale, [
      toe + (stride && id === "HL" ? 14 * run : 0),
      fold - contact * up - 15 * soak + .55 * Math.min(0, p.ParamBob + 4),
      .21 * rollFoot,
      compression * (1.3 * pressure + .12 * up + 1.5 * reach),
      .41 * rollFoot
    ]);
  }

  return pieces;
}
