/** 芋圆靠近地面的胸腹、耳缘回弹和跳花落地。 */
import marks from "../art/landmarks.json" with {type: "json"};
import pin from "../../rig/joints/pin";

/**
 * 肩前移时将重量交给两前掌，幼年只露出一只后掌，跳花时整组着地点横移。
 * @param p 当前物种独立时钟输出的动作参数。
 * @param stage 幼年、成长、成年对应的序号。
 * @param scale 原画标注转换为逻辑像素的比例。
 * @returns 躯干、头颈和附肢在本帧的关节控制值。
 */
export default function illustrate(p: Record<string, number>, stage: number, scale: number): Record<string, number[]> {
  const mark = marks[stage];

  const {
    ParamRest: rest, ParamRun: run, ParamBreath: air, ParamStretch: stretch
  } = p;

  const roll = p.ParamRoll;

  const scent = p.ParamNose ?? 0;

  const press = p.ParamBob;

  const jump = p.ParamJump * (.82 - p.ParamPlay * .17);

  const side = (p.ParamAcross ?? 0) * .2;

  const groom = p.ParamGroom ?? 0;

  const scratch = p.ParamScratch ?? 0;

  const rub = p.ParamRub ?? 0;

  const low = stage === 0;

  const juvenile = stage === 1;

  const tuck = rest * (juvenile ? 11 : 5);

  const rise = run * (juvenile ? 4 : (low ? 2 : 7));

  const shake = p.ParamRock ?? 0;

  const slope = (low ? .43 : 1) * (p.ParamPitch * .42 + roll * 4 + shake * .22);

  const lift = jump + tuck - rise + press * .62 - air * .47;

  const body = [
    side + 1.8 * stretch + .24 * shake,
    lift,
    slope,
    1 + .008 * air + .031 * stretch - .017 * run,
    1 + .014 * air - tuck * .012 - .023 * stretch - .004 * press
  ];

  const drop = p.ParamHeadY * (low ? .26 : .56) + p.ParamAngleY * 2 + rest * (low ? -1 : 6) - 1.5 * groom;

  const turn = (low ? .2 : (juvenile ? .34 : .54)) * p.ParamAngleZ + 2.4 * p.ParamAngleY - slope * .41;

  const head = [
    (low || juvenile ? .27 : .48) * p.ParamHeadX + 2.5 * p.ParamAngleX + .57 * scent - 2 * rest,
    Math.max(low ? -.2 : (juvenile ? -1.5 : -4), drop + .43 * scent - (low || juvenile ? Math.min(0, turn) * .65 : 0)),
    turn
  ];

  const pieces: Record<string, number[]> = {
    body,
    head,
    front: [
      scratch > .05 ? 2 : Number(groom > .05)
    ],
    EarL: [
      0,
      1.9 * p.ParamEarL,
      -7 * p.ParamEarL - 3 * p.ParamSpring,
      1.4 * p.ParamSpring
    ],
    EarR: [
      0,
      2.4 * p.ParamEarR,
      8 * p.ParamEarR + 2 * p.ParamSpring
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

    const near = id[1] === "L";

    const step = p[`ParamStep${id}`] ?? 0;

    const up = p[`ParamLift${id}`] ?? 0;

    const swing = p[`ParamTilt${id}`] ?? 0;

    const wash = fore ? (near ? groom : scratch) : 0;

    const stride = step * (run + (1 - run) * (.56 - .2 * stretch));

    const toe = side + stride + (fore ? 3 : -4) * stretch + 3 * rub * wash;

    // 抬起的远前掌在跑步时下摆到远后掌的透视高度。
    const ground = juvenile && id === "FR" ? 26 * scale * (run + rest) : 0;

    const draw = wash * (low ? 2 : 9) * (1 + .3 * rub);

    const sole = jump + ground - draw - (low ? .24 : .61) * up;

    pieces[id] = pin(bone, mark.body, body, scale, [
      toe,
      sole,
      .31 * swing - 6 * wash,
      (fore ? -.13 : .2) * up
    ]);
  }

  return pieces;
}
