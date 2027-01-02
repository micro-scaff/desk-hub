/** 栗子的抱团、探鼻和短足落点，按年龄区分胸前蜷足与触地足。 */
import marks from "../art/landmarks.json" with {type: "json"};
import pin from "../../rig/joints/pin";

/**
 * 背刺随躯干整体起伏。成年吻部离地很近，限制下探并用颈部后撤表现收身。
 * @param p 当前物种独立时钟输出的动作参数。
 * @param stage 幼年、成长、成年对应的序号。
 * @param scale 原画标注转换为逻辑像素的比例。
 * @returns 躯干、头颈和附肢在本帧的关节控制值。
 */
export default function illustrate(p: Record<string, number>, stage: number, scale: number): Record<string, number[]> {
  const mark = marks[stage];

  const {
    ParamRun: run, ParamRest: rest, ParamBreath: air, ParamReach: reach
  } = p;

  const baby = stage === 0;

  const grown = stage === 2;

  const curl = p.ParamCurl ?? 0;

  const sniff = p.ParamSniff ?? 0;

  const recoil = p.ParamBob;

  const bow = p.ParamPitch * .48 + reach * (grown ? -2.5 : 1);

  const gather = (baby ? 3 : 6) * curl;

  const lift = (baby ? 7 : 4) * run;

  const pressure = p.ParamPressureFR ?? 0;

  const body = [
    1.6 * reach - 2 * rest + 3 * pressure * p.ParamPlay,
    .72 * recoil - lift + gather - 1.1 * air,
    bow + 3.5 * curl * air,
    1 - .074 * curl + .04 * reach + .008 * air,
    1 - .069 * curl - .021 * reach + .015 * air
  ];

  const push = p.ParamPlay;

  const tip = (grown ? .11 : .18 - .09 * push) * p.ParamHeadY;

  const turn = p.ParamAngleZ * (grown || baby ? .29 : .37);

  const home = (grown ? -5 : -2) * rest;

  const nose = [
    (.27 - .2 * push) * p.ParamHeadX + 1.7 * p.ParamAngleX - 3 * curl + .66 * sniff,
    tip + home - .67 * sniff - 2 * run,
    turn + (grown ? -1 : 5) * curl - .4 * bow
  ];

  const pieces: Record<string, number[]> = {
    body,
    head: nose,
    front: [
      p.ParamPawFrontHL > .05 ? 3 : Number(p.ParamPawFrontFL > .05)
    ],
    EarL: [
      1.4 * curl,
      1.7 * curl,
      -7.6 * p.ParamEarL + 6 * curl - 3 * p.ParamSpring
    ],
    EarR: [
      -1.2 * curl,
      curl,
      7.2 * p.ParamEarR - 4 * curl
    ]
  };

  if (push > 0) {

    // 小刺猬鼻尖高，栗子会弹到鼻前。成年后低头沿地面拱动。
    const hop = 1 - p.ParamBallX;

    const x = (baby ? 222 : 234) + 5 * p.ParamBallX;

    const y = 222 - (grown ? 3 : (baby ? 70 : 85)) * hop - 7 * p.ParamBallY;

    pieces.Chestnut = [
      x,
      y,
      .7,
      1
    ];
    pieces.BallShadow = [
      x,
      237,
      .73 * (1 - .53 * hop),
      1
    ];
  }

  for (const [
    id,
    bone
  ] of Object.entries(mark.bones)) {
    if (!(/^[FH][LR]$/u).test(id)) {
      continue;
    }

    const front = id[0] === "F";

    const near = id[1] === "L";

    const step = p[`ParamStep${id}`] ?? 0;

    const up = p[`ParamLift${id}`] ?? 0;

    const claw = p[`ParamTilt${id}`] ?? 0;

    const rub = p[`ParamPawFront${id}`] ?? 0;

    if (baby && front) {
      pieces[id] = [
        .14 * step + (near ? 1 : -1) * (1.8 * curl + 1.5 * rub),
        -.17 * up - 1.4 * sniff - 2 * curl,
        .21 * claw,
        -.12 * up
      ];

      continue;
    }

    const fold = front ? -1 : 1;

    const prowl = stage === 1 && id === "FR" ? scale * 30 * (run + rest) : 0;

    const rake = Math.min(1, Math.max(0, rub));

    const toe = step * (.56 + .44 * run) + (front ? 8 : -3) * reach + fold * 5 * curl;

    const height = (.62 - .39 * rake) * up + 2.7 * curl;

    pieces[id] = pin(bone, mark.body, body, scale, [
      toe,
      prowl - height,
      claw * .27,
      fold * (.16 * height + .8 * reach),
      claw * .42
    ]);
  }

  return pieces;
}
