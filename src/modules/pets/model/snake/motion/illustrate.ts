/** 青团的行波从颈后向尾尖传播，盘卧时只保留腹部起伏。 */

/**
 * 按原画上松卷、舒展和盘绕三种体态分配颈部伸展、俯仰及尾尖摆幅。
 * @param p 物种时钟采样及交互叠加后的关节参数。
 * @param stage 年龄序号，依次为幼年、成长和成年。
 * @param scale 标注坐标到 256 逻辑画布的比例。
 * @returns 各关节的位移、转角、弯曲量及躯干缩放。
 */
export default function illustrate(p: Record<string, number>, stage: number, scale: number): Record<string, number[]> {
  const {
    ParamRest: curl, ParamBreath: air, ParamRun: travel
  } = p;

  const sin = p.ParamWaveSin ?? 0;

  const cos = p.ParamWaveCos ?? 0;

  const phase = sin || cos ? Math.atan2(sin, cos) : 0;

  const strength = Math.hypot(sin, cos);

  const slender = stage === 1;

  const coil = stage === 2;

  const stretch = slender ? .055 : .106;

  const extend = p.ParamStretch * p.ParamMouthOpenY;

  const swallow = p.ParamFeed * (p.ParamSwallow ?? 0);

  const throat = 4 * swallow * (1 - swallow);

  const lift = (slender ? 1.7 : 1.2) * strength;

  const body = [
    (slender ? -2.5 : -1.6) * travel,
    .89 * p.ParamJump + .8 * curl - lift,
    -.37 * p.ParamAngleX + .5 * sin,
    1 + stretch * travel + .011 * air - .026 * curl,
    1 - .041 * travel + .012 * air - .035 * curl
  ];

  // 动作采样仍携带从盘绕姿态展开的总位移。将它换算为三套原画各自的局部颈程。
  const sweep = (slender ? .17 : .27) * (p.ParamHeadX - 38 * travel);

  const reach = sweep + (slender ? .7 : 5) * travel + 2 * cos;

  const press = (stage === 0 ? .106 : .26) * p.ParamHeadY;

  const nod = .55 * p.ParamAngleZ + 3 * p.ParamMouthOpenY - 3.7 * extend;

  const flex = p.ParamTail + .33 * p.ParamTailLag;

  return {
    body,
    head: [
      reach,
      press + 1.7 * sin,
      nod
    ],
    Neck: [
      reach,
      press + 1.7 * sin,
      0,
      (coil ? 3 : 2) * sin + .27 * sweep + 1.3 * throat
    ],
    Tail: [
      -1.8 * cos,
      -.47 * sin,
      (slender ? 6 : 4) * flex,
      1.3 * flex
    ],
    wave: [
      phase,
      (slender ? 5.5 : 2.6) * strength,
      (slender ? 246 : 218) * scale,
      2.2 * strength
    ],
    eyes: [
      1,
      1
    ]
  };
}
