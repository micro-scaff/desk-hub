/** 星星的探路、蹬离、收膜和空中平衡。 */
import marks from "../art/landmarks.json" with {type: "json"};
import pin from "../../rig/joints/pin";

/**
 * 起跳由后足承重，飞膜在离地后舒展。幼年贴地爬行，成长期伸手攀附，成年期展膜转向。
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

  const jump = p.ParamJump;

  const junior = stage === 1;

  const adult = stage === 2;

  const glide = p.ParamGlide ?? 0;

  const drift = p.ParamWind ?? 0;

  const climb = (p.ParamStep ?? 0) * p.ParamPlay;

  const rub = p.ParamRub ?? 0;

  const groom = p.ParamGroom ?? 0;

  const roll = p.ParamRoll;

  const lift = jump * (junior ? .34 : .83);

  const fan = run - glide;

  const fold = (adult ? .96 : .46) * (rest + .38 * fan + .2 * p.ParamFeed);

  const bank = (adult ? .53 : .32) * p.ParamPitch + 3.1 * drift + 4.3 * roll;

  const body = [
    2 * climb - 1.9 * drift,
    lift - 4.6 * fan + 3.6 * rest + .54 * p.ParamBob - .7 * air,
    bank,
    1 + .007 * air - .085 * fold + .013 * glide,
    1 + .012 * air - .091 * fold - .019 * glide
  ];

  const sniff = p.ParamNose ?? 0;

  const pieces: Record<string, number[]> = {
    body,
    head: [
      .41 * p.ParamHeadX + 1.6 * p.ParamAngleX + .64 * sniff,
      .41 * p.ParamHeadY + 3 * rest + 1.5 * drift + .7 * sniff,
      .59 * p.ParamAngleZ - .33 * bank
    ],
    Tail: [
      1.9 * p.ParamTailTip - drift,
      -2 * p.ParamTailLag - 3 * glide,
      (junior ? 3.3 : 5) * p.ParamTail + 2.2 * p.ParamTailTip - bank * .6,
      2.8 * p.ParamTailLag + 1.8 * p.ParamTailTip
    ],
    EarL: [
      .3 * sniff,
      1.4 * p.ParamEarL,
      -8 * p.ParamEarL - 4.1 * p.ParamSpring
    ],
    EarR: [
      -.8 * glide,
      1.5 * p.ParamEarR,
      7.8 * p.ParamEarR + 3.8 * p.ParamSpring
    ]
  };

  if (p.ParamPlay > 0) {
    const x = (stage === 0 ? 209 : 229) + .19 * p.ParamBallX;

    const y = (junior ? 145 : (adult ? 103 : 221)) + lift + 5 * climb - 29 + p.ParamBallY * .35;

    pieces.Star = [
      x,
      y,
      .68,
      1
    ];
    pieces.Twinkle = pieces.Star;
    pieces.Branch = stage === 0 ? [
      216,
      205,
      .55,
      1
    ] : [
      221,
      165,
      .94,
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

    const fore = id[0] === "F";

    const left = id[1] === "L";

    const side = left ? -1 : 1;

    const step = p[`ParamStep${id}`] ?? 0;

    const up = p[`ParamLift${id}`] ?? 0;

    const grip = p[`ParamTilt${id}`] ?? 0;

    const splay = 3 * glide - (adult ? 3 : 6) * fold;

    if (fore && (junior || adult)) {
      const paw = side * splay + step * .11 + 3.4 * climb + 2 * reach;

      const liftHand = -up * .19 + side * (.52 * drift + 3.4 * climb + rub * groom);

      pieces[id] = [
        paw - side * (adult ? 1.8 : 4) * groom,
        liftHand - 2.4 * groom + 4 * fold,
        .17 * grip + side * (1.8 * glide + (adult ? 1 : 4) * fold),
        .1 * up - 2 * fold
      ];

      continue;
    }

    // 飞行原画的远后足自然高于近足，接近地面时向下收，离地后由飞膜牵引。
    const suspended = adult && !left;

    const gather = suspended ? 6.5 * fan : 0;

    const airStep = step * (1 - .87 * glide) * (.31 + .69 * run);

    const toe = airStep + side * splay * (1 - run) + 2.7 * climb + (fore ? 5 : -3) * reach;

    const high = up * (.49 - .35 * glide);

    pieces[id] = pin(bone, mark.body, body, scale, [
      toe,
      lift + gather - high + 2.1 * drift,
      grip * .15,
      (fore ? -.14 : .11) * high + 1.6 * fold,
      grip * .24
    ]);

    if (adult) {

      // 展膜时后爪随身体偏转，触地时再锁定。收膜动作沿褶皱方向滑回。
      const free = Math.min(1, Math.max(glide, .86 * fold * (1 - run)));

      const leg = pieces[id];

      leg[0] += (side * splay - leg[0]) * free;
      leg[1] += (-2 * glide - leg[1]) * free;
      leg[3] *= 1 - free;
    }
  }

  return pieces;
}
