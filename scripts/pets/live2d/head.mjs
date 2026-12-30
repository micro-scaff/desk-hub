import hairs from "./fur.mjs";

const line = "#683932";

function ear({
  add, dog
}, s) {
  const side = s < 0 ? "L" : "R";

  const key = `ParamEar${side}`;

  const tip = dog
    ? "M24 -42 C39 -64 68 -63 77 -42 C85 -26 91 4 89 20 Q90 17 85 14 C83 39 56 35 49 14 Q39 -19 24 -42Z"
    : "M20 -41 Q46 -85 65 -81 C76 -76 75 -38 68 -10 L62 -16 L57 -4Z";

  const cut = dog
    ? `<path d="M43 -48 C75 -77 99 30 68 23 Q60 22 56 14 Q78 20 69 -25 Q64 -49 43 -48" fill="#ffdb87" opacity=".26"/>
    <path d="M54 -40 Q71 -29 66 6 Q74 -20 64 -36 M83 5 Q82 19 73 21" fill="#55232a" opacity=".35"/>`
    : `<path d="M32 -44 Q55 -79 63 -74 Q71 -66 63 -23" fill="#fff3d3"/>
    <path d="M38 -41 Q59 -75 62 -68 Q67 -60 61 -25" fill="url(#pink)"/>
    <path d="M54 -24 L41 -51 Q53 -49 58 -41 L56 -50 Q63 -44 64 -36 L70 -39 Q69 -26 63 -23" fill="#fff2d4"/>
    <path d="M54 -59 Q61 -69 62 -55 Q59 -62 54 -59" fill="#fff" opacity=".65"/>`;

  const box = dog ? [
    19,
    -65,
    75,
    104
  ] : [
    16,
    -86,
    63,
    88
  ];

  const opts = {
    parent: "Head",
    params: [
      key,
      "ParamSpring",
      "ParamAngleX",
      ...dog ? [] : [
        "ParamRun"
      ]
    ],
    columns: 4,
    rows: 6,
    warp: (x, y, p) => {
      const f = (y + 38) / (dog ? 68 : -44);

      const a = 0.26 * p[key] + 0.11 * p.ParamSpring;

      return [
        s * (x + f * a * 39) + p.ParamAngleX * 5 + (dog ? 0 : (s > 0 ? -9 : 15) * p.ParamRun),
        y + f * (x - 43) * a * (dog ? -1 : 1) + (!dog && s > 0 ? 6 * p.ParamRun : 0)
      ];
    }
  };

  add(
      `${dog ? "Ink_" : "Base_"}Ear${side}`,
      box,
      `<path d="${tip}" fill="url(#${dog ? "ink" : "base"})" stroke="${line}" stroke-width="3.1"/>`,
      opts
  );
  add(
      `Silk${side}`,
      box,
      `<path d="${tip}" fill="url(#shade)" stroke="${line}" stroke-width="1.4"/>${cut}${hairs(`ear${ side}`, tip, box, (x, y) => {
        return 1.2 + y * 0.012;
      })}`,
      opts
  );
}

/** 绘制头部轮廓、额纹及分区脸颊，随转头方向改变脸宽和花纹透视。 */
export default function head(rig) {
  const {
    dog, add
  } = rig;

  if (!dog) {
    for (const s of [
      -1,
      1
    ]) {
      ear(rig, s);
    }
  }

  const shape = dog
    ? "M-75 7 C-76 -35 -48 -58 -4 -58 C48 -59 73 -32 73 3 Q74 31 54 43 C27 61 -23 59 -53 46 Q-80 33 -75 7Z"
    : "M-76 7 C-76 -35 -44 -57 -9 -56 L0 -62 L-1 -57 Q6 -60 12 -59 L8 -56 C50 -54 73 -33 76 6 L80 13 L76 13 Q80 21 86 24 L77 26 L82 31 L70 34 Q61 50 24 55 C-10 60 -53 55 -70 35 L-83 32 L-78 26 L-86 24 Q-78 17 -76 7Z";

  const box = [
    -90,
    -66,
    180,
    128
  ];

  const opts = {
    parent: "Head",
    params: [
      "ParamFluff",
      "ParamAngleX",
      "ParamAngleY"
    ],
    columns: 9,
    rows: 6,
    warp: (x, y, p) => {
      return [
        x * (0.961 + 0.039 * p.ParamFluff) + p.ParamAngleX * (1 - (x / 86) ** 2) * 7,
        y + 3 * p.ParamAngleY * (1 - (y / 64) ** 2)
      ];
    }
  };

  add("Base_Head", box, `<path d="${shape}" stroke="${line}" stroke-width="3.6" fill="url(#base)"/>`, opts);
  const fleece = hairs("cheekMask", shape, box, (x, y) => {
    return Math.atan2(y + 31, x * 0.86);
  });

  const fur = `<path fill="#fff9dc" opacity=".42" d="M-65 -16 Q-57 -43 -22 -48 L-29 -43 L-17 -45 Q-36 -38 -44 -29 L-43 -34 Q-54 -31 -65 -16 M30 -44 Q50 -40 61 -22 L48 -32 L52 -26 Q44 -35 30 -44"/>
    <path d="M-71 27 Q-64 32 -53 29 L-55 33 Q-27 32 -15 14 Q-2 -2 17 15 Q30 35 54 32 L49 28 L69 28 Q48 57 1 54 Q-48 55 -71 27" fill="url(#cream)"/>
    <path d="M-54 38 Q-14 54 43 41 Q12 57 -32 49Z" fill="#fffaf0" opacity=".43"/>
    <path d="M-58 -23 Q-51 -37 -36 -40 L-42 -35 L-36 -36 L-56 -20 L-49 -30Z M18 -49 Q23 -49 28 -41 L24 -42 L28 -36 Q20 -40 18 -49" fill="#fff8df" opacity=".47"/>
    ${dog ? "<path d=\"M-14 7 Q-5 -8 -7 -28 L-4 -25 Q-3 -39 2 -51 Q7 -39 7 -31 L11 -33 L10 -21 Q10 -3 18 10Z\" fill=\"url(#cream)\"/>" : ""}`;

  const marks = {
    Stripes:
      "M-14 -56 Q2 7 10 -58 Q1 -62 -14 -56 M-43 -46 Q-19 -6 -22 -53Z M20 -53 Q18 -10 40 -47Z M-72 6 Q-38 3 -69 16Z M-73 20 Q-35 15 -68 29Z M71 6 Q39 3 67 16Z M72 20 Q35 15 67 29Z",
    Patch: "M-69 -9 Q-72 -24 -51 -40 Q-35 -52 -8 -54 Q-8 -28 -19 -11 C-30 11 -69 19 -69 -9 M7 -54 Q49 -53 63 -25 Q36 -1 17 -16 Q7 -23 7 -54",
    Spots:
      "M-56 -25 a15 12 -40 1 0 30 -6 a15 12 -40 1 0 -30 6 M13 -38 a9 8 0 1 0 18 0 a9 8 0 1 0 -18 0 M39 -23 a11 10 0 1 0 22 0 a11 10 0 1 0 -22 0 M-15 -38 a6 6 0 1 0 12 0 a6 6 0 1 0 -12 0"
  };

  for (const [
    type,
    d
  ] of Object.entries(marks)) {
    const param = `Param${type}`;

    add(`Ink_Forehead${type}`, box, `<path d="${d}" fill="url(#ink)"/>`, {
      ...opts,
      params: [
        "ParamAngleX",
        "ParamFluff",
        "ParamSeed",
        param
      ],
      fade: p => {
        return p[param];
      },
      warp: (x, y, p) => {
        return [
          x * (0.96 + 0.04 * p.ParamFluff) + (1 - (x / 86) ** 2) * (p.ParamAngleX * 8 + p.ParamSeed * 6),
          y + (y + 58) * 0.115 * p.ParamSeed * Math.sin(0.08 * x)
        ];
      }
    });
  }

  add("Sheen", box, `<path d="${shape}" fill="url(#shade)" stroke="${line}" stroke-width="1.55"/>${fur}${fleece}`, opts);

  for (const s of [
    -1,
    1
  ]) {
    const side = s < 0 ? "L" : "R";

    add(`Tuft${side}`, [
      45,
      6,
      38,
      34
    ], "<path d=\"M62 11 Q75 15 79 23 L70 23 L78 29 L61 32 L66 28 L48 31\" fill=\"#fff8df\" opacity=\".55\"/>", {
      parent: "Head",
      params: [
        "ParamFluff"
      ],
      warp: (x, y) => {
        return [
          s * (x - (dog ? 13 : 0)),
          y
        ];
      },
      fade: p => {
        return p.ParamFluff;
      }
    });
  }

  if (dog) {
    for (const s of [
      -1,
      1
    ]) {
      ear(rig, s);
    }
  }
}
