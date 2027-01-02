/** 云朵用后臀蓄力，蓬尾抵消俯仰，成年个体缩小甩尾幅度。 */
import marks from "../art/landmarks.json" with {type: "json"};
import pin from "../../rig/joints/pin";

/**
 * 逐龄反解后掌支撑，成长期坐姿洗脸时托腮的前掌留在口鼻附近。
 * @param p 当前物种独立时钟输出的动作参数。
 * @param stage 幼年、成长、成年对应的序号。
 * @param scale 原画标注转换为逻辑像素的比例。
 * @returns 躯干、头颈和附肢在本帧的关节控制值。
 */
export default function illustrate(p: Record<string, number>, stage: number, scale: number): Record<string, number[]> {
  const mark = marks[stage];

  const {
    ParamRun: run, ParamRest: rest, ParamBreath: air, ParamRoll: roll
  } = p;

  const junior = stage === 1;

  const young = stage === 0;

  const gather = p.ParamBob;

  const jump = p.ParamJump * (junior ? .45 : .87) - (young ? 9 : 0) * p.ParamPlay;

  const wash = p.ParamGroom ?? 0;

  const scratch = -(p.ParamScratch ?? 0);

  const brush = p.ParamRub ?? 0;

  const dip = (junior ? 10 : 5) * rest;

  const shake = p.ParamRock ?? 0;

  const reach = p.ParamStretch;

  const rise = (junior ? 1 : (young ? 4 : 7)) * run;

  const pitch = .45 * p.ParamPitch + 4.7 * roll + .29 * shake;

  const body = [
    .3 * shake - 2 * roll,
    jump + dip - rise + .49 * gather - .6 * air,
    pitch,
    1 + .012 * air + .043 * reach + .021 * rest,
    1 + .016 * air - .0055 * gather - (junior ? .15 : .08) * rest - .025 * reach
  ];

  const nose = p.ParamNose ?? 0;

  const nod = (young ? .32 : .49) * p.ParamHeadY + .46 * nose + 2 * p.ParamAngleY;

  const dx = (young ? .56 : 1) * (.5 * p.ParamHeadX + 2.5 * p.ParamAngleX + .48 * nose);

  const dy = (young ? Math.max(-.3, nod) : nod) + (young ? -1 : 6) * rest;

  const tilt = (young ? .29 : .57) * p.ParamAngleZ - pitch * .27;

  const tail = p.ParamTail;

  const tip = p.ParamTailTip;

  const lag = p.ParamTailLag;

  const flick = p.ParamSpring;

  const pieces: Record<string, number[]> = {
    body,
    front: [
      Number(wash + scratch > .05)
    ],
    head: [
      dx,
      dy,
      tilt
    ],
    Tail: [
      (junior ? 1.2 : 2.2) * (tip + lag),
      (young ? 2 : 3) * tip,
      (junior ? 3.2 : 5) * tail - pitch * .6,
      3.3 * lag + 1.8 * tip
    ],
    EarL: [
      0,
      1.7 * p.ParamEarL,
      -8 * p.ParamEarL - 4 * flick,
      1.7 * flick
    ],
    EarR: [
      0,
      1.9 * p.ParamEarR,
      8.8 * p.ParamEarR + 2.6 * flick
    ]
  };

  if (p.ParamPlay > 0 && !junior) {

    // 让右沿的砂粒留在脸颊外侧。
    pieces.Dust1 = [
      16,
      6,
      .82
    ];
    pieces.Dust3 = pieces.Dust1;
    pieces.Dust5 = pieces.Dust1;
  }

  if (young && p.ParamPlay > 0) {
    pieces.SandBath = [
      0,
      9,
      .88
    ];
    pieces.Basin = [
      0,
      8,
      .89
    ];
  }

  for (const [
    id,
    bone
  ] of Object.entries(mark.bones)) {
    if (!(/^[FH][LR]$/u).test(id)) {
      continue;
    }

    const fore = id[0] === "F";

    const near = id[1] === "L";

    const step = p[`ParamStep${id}`] ?? 0;

    const risePaw = p[`ParamLift${id}`] ?? 0;

    const tiltPaw = p[`ParamTilt${id}`] ?? 0;

    if (junior && fore) {
      const sort = p.ParamSort ?? 0;

      const rub = brush * (wash + scratch);

      // 已经托起的远掌跟随脸部，近掌留在胸前拨砂或分拣食物。
      pieces[id] = near ? [
        .25 * step + .4 * sort,
        -7 * wash - 4 * rub - .39 * risePaw,
        -6 * scratch + .21 * tiltPaw,
        -1.8 * wash
      ] : [
        .76 * dx + .09 * step,
        .73 * dy + .8 * tilt + 2 * rub - .21 * risePaw,
        -1.5 * wash,
        .4 * sort
      ];

      continue;
    }

    if (stage === 2 && id === "HR") {

      // 远掌只露出一截脚踝，落地时在近掌后方，侧躺后沿腹侧收起。
      const tuck = .55 * rest + .32 * Math.abs(shake) / 6;

      const raise = (.51 - .22 * rest) * risePaw + (.24 + .49 * rest) * (p.ParamLiftHL ?? 0) * (1 - run);

      pieces[id] = pin(bone, mark.body, body, scale, [
        step * (.36 + .64 * run) + 11 * tuck,
        jump - raise + 1.1 * tuck,
        .18 * tiltPaw,
        .06 * risePaw
      ]);

      continue;
    }

    const groom = fore && near ? wash + scratch : 0;

    const press = p[`ParamPressure${id}`] ?? 0;

    pieces[id] = pin(bone, mark.body, body, scale, [
      step * (.36 + .64 * run) + 2.5 * brush * groom,
      jump - (young ? .28 : .48) * risePaw - groom * (5 + 3 * brush),
      .32 * tiltPaw - 8 * groom,
      (fore ? -1 : 1) * (.18 * risePaw + 1.4 * press)
    ]);
  }

  return pieces;
}
