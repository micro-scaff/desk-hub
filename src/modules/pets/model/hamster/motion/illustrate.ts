/** 豆豆的颊囊呼吸、捧食前掌与轮内小跑。 */
import marks from "../art/landmarks.json" with {type: "json"};
import pin from "../../rig/joints/pin";

/**
 * 幼鼠按低伏四足姿态着地，直立和坐姿保留双掌捧食，跑轮时按后足水平位置修正轮缘高度。
 * @param p 当前物种独立时钟输出的动作参数。
 * @param stage 幼年、成长、成年对应的序号。
 * @param scale 原画标注转换为逻辑像素的比例。
 * @returns 躯干、头颈和附肢在本帧的关节控制值。
 */
export default function illustrate(p: Record<string, number>, stage: number, scale: number): Record<string, number[]> {
  const mark = marks[stage];

  const {
    ParamBreath: air, ParamRun: run, ParamRest: rest, ParamPlay: wheel
  } = p;

  const low = stage === 0;

  const round = stage === 2;

  const sway = p.ParamRoll;

  const groom = p.ParamGroom ?? 0;

  const scratch = p.ParamScratch ?? 0;

  const sniff = p.ParamNose ?? 0;

  const rub = p.ParamRub ?? 0;

  const puff = p.ParamPuff ?? 0;

  const cheek = p.ParamCheek ?? 0;

  const chew = p.ParamChew ?? 0;

  const jump = (stage === 1 ? .65 : .86) * p.ParamJump - (low ? 9 : 2) * wheel;

  const rise = (low ? 8 : 4) * run;

  const settle = rest * (low ? 4 : (round ? 5 : 9));

  const rock = p.ParamRock ?? 0;

  const lean = .52 * p.ParamPitch + .37 * rock + 4 * sway;

  const body = [
    .24 * rock + 1.4 * p.ParamStretch + wheel * (low ? 8 : 1),
    jump + settle - rise - air * .56 + p.ParamBob * .68,
    lean,
    1 + .009 * air + .012 * puff + .029 * rest,
    1 + .015 * air - (low || round ? .065 : .135) * rest - .041 * wheel
  ];

  const dx = (round || low ? .61 : 1) * (p.ParamHeadX * .47 + 2 * p.ParamAngleX + 4.8 * cheek + .46 * sniff);

  const dy = p.ParamHeadY * (round ? .21 : .52) + p.ParamAngleY * 2 + settle * (low || round ? .15 : .94) + .5 * chew;

  const angle = (round ? .23 : (low ? .39 : .59)) * p.ParamAngleZ - .24 * lean;

  const pieces: Record<string, number[]> = {
    body,
    front: [
      scratch > .05 ? 2 : Number(groom > .05)
    ],
    head: [
      dx,
      dy,
      angle
    ],
    EarL: [
      .5 * puff,
      0,
      -8 * p.ParamEarL - 3 * p.ParamSpring
    ],
    EarR: [
      -.8 * puff,
      0,
      8.7 * p.ParamEarR + 2 * p.ParamSpring
    ]
  };

  for (const [
    id,
    bone
  ] of Object.entries(mark.bones)) {
    if (!(/^[FH][LR]$/u).test(id)) {
      continue;
    }

    const fore = id[0] === "F";

    const left = id[1] === "L";

    const step = p[`ParamStep${id}`] ?? 0;

    const up = p[`ParamLift${id}`] ?? 0;

    const tilt = p[`ParamTilt${id}`] ?? 0;

    const reach = fore ? groom + (left ? 0 : scratch) : 0;

    if (fore && !low) {
      const contact = round || !left;

      const stroke = (left ? 1 : -1) * reach * rub;

      // 两掌随颊囊开合，轮内前后摆动不能把掌心拉过鼻尖。
      const swing = (left ? -1 : 1) * run * (2 + .18 * up);

      pieces[id] = [
        (contact ? dx : dx * .35) + .1 * step + swing - 2 * stroke,
        (contact ? dy - chew : .25 * dy - 8 * reach) - .16 * up + 2 * stroke,
        1.7 * stroke + .12 * tilt,
        left ? -puff : puff
      ];

      continue;
    }

    const reachX = step * (.38 + .62 * run) * (1 - wheel * (round ? .72 : .32)) + wheel * (low ? 8 : 1);

    const axle = (bone[2] - mark.body[0]) * scale + reachX;

    const rim = wheel * ((round ? .72 : 1) * (121 - Math.sqrt(Math.max(1, 121 ** 2 - axle ** 2))));

    pieces[id] = pin(bone, mark.body, body, scale, [
      reachX + 2 * rub * reach,
      jump - rim - .49 * up - (6 + 2.8 * rub) * reach,
      .27 * tilt - .32 * wheel * axle,
      (fore ? -.12 : .15) * up
    ]);
  }

  return pieces;
}
