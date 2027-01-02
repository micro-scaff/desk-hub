/** 慢慢的背甲刚性支撑、四足攀行与颈根回缩。 */
import pin from "../../rig/joints/pin";
import landmarks from "../art/landmarks.json" with { type: "json" };

/**
 * 根据原画中的甲缘开口限定头颈活动范围，每次仅让一只脚离开支撑面。
 * @param p 物种时钟采样及交互叠加后的关节参数。
 * @param stage 年龄序号，依次为幼年、成长和成年。
 * @param scale 标注坐标到 256 逻辑画布的比例。
 * @returns 各关节的位移、转角、弯曲量及躯干缩放。
 */
export default function illustrate(p: Record<string, number>, stage: number, scale: number): Record<string, number[]> {
  const {
    bones, body: center
  } = landmarks[stage];

  const {
    ParamRest: hide, ParamRun: crawl, ParamReach: reach, ParamBreath: air
  } = p;

  const young = stage === 0;

  const mature = stage === 2;

  const mouth = p.ParamFeed * (p.ParamBite ?? 0);

  const height = young ? 2 : 8;

  const jump = .91 * p.ParamJump;

  const body = [
    -.43 * reach,
    jump + .76 * p.ParamBob + height * hide - 1.8 * reach,
    .54 * p.ParamPitch + .61 * mouth,
    1,
    1 + .0038 * air
  ];

  // 幼龟的头颈藏在甲缘下，成年龟俯首，探头时先抬起下巴。
  const extension = (young ? .17 : .29) * p.ParamHeadX - (mature ? 6 : (young ? 0 : 8)) * hide;

  const elevation = (young ? .11 : (mature ? .063 : .21)) * p.ParamHeadY - (mature ? 8 : 1) * crawl;

  const nod = .58 * p.ParamAngleZ + (mature ? -6.5 : .7) * crawl + (young ? 2 : 9) * p.ParamFeed * p.ParamAngleY;

  const result: Record<string, number[]> = {
    body,
    head: [
      extension,
      elevation,
      nod
    ],
    Neck: [
      extension,
      elevation,
      0,
      (mature ? -1.6 : 2.4) * hide + 1.6 * reach
    ],
    Tail: [
      1.8 * hide,
      -.74 * p.ParamTailLag,
      12 * p.ParamTail,
      0
    ]
  };

  for (const id of [
    "HL",
    "FL",
    "HR",
    "FR"
  ] as const) {
    const fore = id[0] === "F";

    const near = id[1] === "L";

    const foot = bones[id];

    const rise = p[`ParamLift${id}`] ?? 0;

    const lift = Math.min(young ? 7.1 : 22, rise * (young ? .34 : .86));

    const tuck = (fore ? -1 : 1) * (young ? 1.4 : 6.5) * hide;

    const heightGap = (bones.FL[3] - foot[3] - (near ? 1 : 6)) * scale;

    const floor = Math.max(0, Math.min(young ? 2 : (fore ? 9 : 4), heightGap)) * crawl;

    // 弯肘的方向与屈膝相反，起脚时配合相邻甲片留出空间。
    const chain = pin(foot, center, body, scale, [
      (p[`ParamStep${id}`] ?? 0) + tuck + (fore ? 1 : -1) * reach * 2.2,
      jump + floor - lift - 1.5 * hide,
      0,
      (fore ? -1 : 1) * .19 * lift
    ]);

    chain[4] = (fore ? -1 : 1) * .62 * lift;
    result[id] = chain;
  }

  return result;
}
