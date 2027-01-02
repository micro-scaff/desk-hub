/** 青柠的单爪栖息、起飞收趾和主翼扇动。 */
import pin from "../../rig/joints/pin";
import landmarks from "../art/landmarks.json" with { type: "json" };

/**
 * 按各年龄原画上翼肘的展开角校准上下拍，长尾在振翅后反向压低。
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
    ParamRun: flight, ParamRest: tuck, ParamBreath: air
  } = p;

  const dip = p.ParamFeed * p.ParamAngleY;

  const fan = p.ParamFan ?? 0;

  const wing = p.ParamWing ?? 0;

  const stretch = p.ParamStretch * wing / 100;

  const back = stage === 2 ? -1 : 1;

  const outstretched = stage === 1;

  // 成长期原画是一脚轻抬、一脚承重。上拍先抬腕，下拍由羽尖滞后释放。
  const stroke = outstretched ? .31 * (wing - 111 * flight) : (.3 + .05 * stage) * wing;

  const sweep = stroke - 4 * fan - 3 * tuck;

  const perch = stage === 2 ? 1 - flight : 0;

  const float = p.ParamJump * (outstretched ? .64 : .72) + 15 * perch;

  const pitch = .37 * p.ParamPitch + 6 * dip * back - 2 * stretch;

  const body = [
    -3 * flight - 2.4 * tuck,
    float + 3 * tuck + 2 * dip + .7 * air,
    pitch,
    1 + .014 * air + .035 * tuck,
    1 + .012 * air - .061 * tuck - .04 * flight
  ];

  const faceX = .23 * p.ParamHeadX + .86 * p.ParamAngleX - 2.2 * back * tuck;

  const faceY = .27 * p.ParamHeadY - 6 * flight - .95 * (p.ParamPlume ?? 0);

  // 远翼在原画中从脸后露出。低头和理羽时保持翅根藏在冠羽后方。
  const draw = outstretched ? .71 * faceX - .37 * faceY - 2.2 * tuck : 0;

  const fold = outstretched ? .91 * faceY : 0;

  const bell = outstretched ? -29 : (stage === 2 ? 2 : 0);

  const result: Record<string, number[]> = {
    body,
    Bell: [
      bell,
      0
    ],
    Chime: [
      bell,
      0
    ],
    BellShadow: [
      bell,
      0
    ],
    head: [
      faceX,
      faceY,
      .64 * p.ParamAngleZ + back * (18 * dip + 7 * p.ParamAngleY) - .33 * pitch
    ],
    WingL: [
      1.7 * fan,
      2.5 * fan,
      sweep,
      .022 * wing + fan
    ],
    WingR: [
      2.8 * p.ParamReach + draw,
      2 * fan + fold,
      -.79 * sweep - 12 * p.ParamReach,
      -1.75 * fan
    ],
    Tail: [
      1.8 * fan + 7 * perch,
      1.7 * p.ParamTailLag,
      (8 - stage) * p.ParamTail - pitch + 2.3 * fan + 10 * perch,
      -1.9 * fan
    ]
  };

  for (const id of [
    "FootL",
    "FootR"
  ] as const) {
    const raised = (id === "FootL") === outstretched;

    const lift = raised ? 6 * tuck : 0;

    const foot = pin(bones[id], center, body, scale, [
      -4 * flight + (id === "FootR" ? -1 : 1) * lift * .44,
      float - 6 * flight - lift
    ]);

    foot[4] = 17 * flight + (raised ? -9 * tuck : 0);
    result[id] = foot;
  }

  return result;
}
