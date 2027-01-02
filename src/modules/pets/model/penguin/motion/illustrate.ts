/** 冰糖以鳍翼平衡蹒跚的小步，伏身后以腹部滑行。 */
import pin from "../../rig/joints/pin";
import landmarks from "../art/landmarks.json" with { type: "json" };

/**
 * 按绒雏、换羽期和成鸟的躯干高度设置入水角与滑行时腹底支撑。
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
    ParamRest: sit, ParamRun: travel, ParamBreath: breathe
  } = p;

  const slide = p.ParamSlide ?? 0;

  const stand = 1 - slide;

  const wobble = (p.ParamShift ?? 0) * stand;

  const paddle = p.ParamFan ?? 0;

  const scoop = p.ParamFeed * p.ParamAngleY;

  const yaw = stage === 0 ? 1 : -1;

  const jump = p.ParamJump * .82;

  const lean = .39 * p.ParamPitch * stand + 4 * scoop * yaw;

  const pitch = lean + (stage === 2 ? 70 : 82) * slide;

  // 长颈成鸟俯冲前先把重心往后移，腹部着地后鳍翼外摆刹车。
  const belly = [
    1,
    24,
    43
  ][stage];

  const stance = [
    .48 * wobble,
    jump + .47 * p.ParamBob * stand + 4 * sit,
    lean,
    1 + .013 * breathe + .024 * sit,
    1 + .011 * breathe - .062 * sit
  ];

  const body = [
    stance[0] - (7 + 2 * stage) * slide,
    stance[1] + belly * slide,
    pitch,
    stance[3] - .06 * slide,
    stance[4] - .106 * slide
  ];

  const scull = ((p.ParamWing ?? 0) - 44 * slide) * (.35 - .04 * stage);

  const swing = paddle * .31;

  const result: Record<string, number[]> = {
    body,
    Snowball: [
      4,
      2
    ],
    Powder: [
      4,
      2
    ],
    head: [
      .18 * p.ParamHeadX * stand + 2.1 * p.ParamRoll - .13 * wobble - (stage === 1 ? 6 : 1) * slide,
      .2 * p.ParamHeadY * stand + 3.1 * slide + 3.2 * scoop,
      .52 * p.ParamAngleZ - (stage === 2 ? .38 : .5) * pitch + yaw * (9 * p.ParamAngleY + 9 * scoop)
    ],
    WingL: [
      -1.6 * slide,
      .14 * paddle,
      scull + swing + (stage === 1 ? -20 : -8) * slide,
      -.18 * paddle
    ],
    WingR: [
      -2.4 * slide,
      .12 * paddle,
      -scull + swing + (stage === 1 ? 38 : 14) * slide,
      .16 * paddle
    ],
    Tail: [
      0,
      .56 * p.ParamTailLag,
      5 * p.ParamTail + slide * 8,
      .45 * wobble
    ]
  };

  for (const side of [
    "L",
    "R"
  ] as const) {
    const id = side === "L" ? "FootL" : "FootR";

    const blade = bones[id];

    const lift = p[`ParamLift${side}`] ?? 0;

    const tilt = p[`ParamTilt${side}`] ?? 0;

    const forward = side === "R" && stage !== 2;

    // 踏步时抵消身体摆动。完全离地后让双脚跟随躯干后收，交替划水。
    const foot = pin(blade, center, stance, scale, [
      p[`ParamStep${side}`] ?? 0,
      jump + (forward ? (bones.FootL[3] - blade[3] - 4) * scale * travel : 0) - .53 * lift * stand
    ]);

    const sweep = side === "R" ? 1 : -1;

    foot[0] = foot[0] * stand - 2 * slide;
    foot[1] = foot[1] * stand - (.38 * sweep * paddle + 2) * slide;
    foot[2] = (forward ? 24 : 13) * slide;
    foot[4] = .55 * tilt * stand + (forward ? 15 * travel * stand : 0) + (forward ? 8 : 46) * slide;
    result[id] = foot;
  }

  return result;
}
