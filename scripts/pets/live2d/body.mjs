import hairs from "./fur.mjs";

const line = "#693831";

function tail({
  dog, add
}) {
  const d = dog
    ? "M-32 27 Q-72 38 -91 9 Q-107 -9 -94 -47 Q-94 -40 -89 -39 Q-87 -53 -69 -64 Q-74 -54 -68 -48 Q-52 -39 -61 -15 L-54 -20 Q-52 -8 -59 -2 Q-56 4 -30 2Z"
    : "M-28 30 Q-96 29 -94 -28 Q-93 -67 -69 -64 C-49 -61 -67 -32 -60 -14 Q-56 2 -30 1Z";

  const box = [
    -104,
    -70,
    83,
    108
  ];

  const opts = {
    parent: "Torso",
    params: [
      "ParamTail",
      "ParamTailTip",
      "ParamTailLag",
      "ParamRun",
      "ParamRest"
    ],
    columns: 5,
    rows: 10,
    warp: (x, y, p) => {
      const f = Math.max(0, (17 - y) / 82);

      const wave = (dog ? 18 : 13) * p.ParamTail * f + (12 * p.ParamTailTip + 7 * p.ParamTailLag) * f * f;

      const raised = dog ? 0 : p.ParamRun;

      return [
        x + wave + 9 * p.ParamRun + 13 * f * p.ParamRest + raised * (-13 - 12 * Math.sin(f * Math.PI) + 10 * f),
        y + f * (40 * p.ParamRest - 9 * p.ParamTail - 23 * raised) + Math.max(0, -x - 47) * p.ParamRun * -0.22
      ];
    }
  };

  add("Base_Tail", box, `<path d="${d}" fill="url(#base)" stroke="${line}" stroke-width="3.3"/>`, opts);
  add(
      "Ink_Rings",
      box,
      "<path d=\"M-93 -24 Q-79 -13 -62 -21 L-60 -12 Q-76 -3 -92 -12Z M-89 -3 Q-69 7 -58 -6 L-53 0 Q-69 14 -82 8Z\" fill=\"url(#ink)\"/>",
      {
        ...opts,
        params: [
          ...opts.params,
          "ParamStripes"
        ],
        fade: p => {
          return p.ParamStripes;
        }
      }
  );
  const cap = dog
    ? "M-94 -46 L-89 -38 Q-85 -56 -69 -63 Q-74 -51 -65 -44 Q-56 -35 -60 -22 L-70 -29 L-67 -22 Q-80 -30 -97 -18 Q-99 -34 -94 -46"
    : "M-93 -28 Q-92 -66 -69 -63 C-55 -61 -61 -43 -61 -28 Q-71 -36 -79 -30 L-77 -35Z";

  add("Tip_Cap", box, `<path d="${cap}" fill="url(#tip)"/>`, opts);
  add(
      "TailLight",
      box,
      `<path d="${d}" fill="url(#shade)" stroke="${line}" stroke-width="1.6"/>${hairs("tail", d, box, (x, y) => {
        return 1.6 - Math.max(0, y + 20) * 0.018;
      })}
    <path d="M-89 -36 Q-87 -55 -75 -56 Q-84 -49 -82 -43 L-85 -46Z" fill="#fff" opacity=".82"/>`,
      opts
  );
}

/** 尾根跟随躯干，尾中、尾尖与摆锤各自影响不同区段。 */
export default function body(rig) {
  const {
    add
  } = rig;

  add("Shadow", [
    14,
    216,
    232,
    39
  ], "<ellipse cx=\"130\" cy=\"237\" rx=\"112\" ry=\"15\" fill=\"url(#shadow)\"/>", {
    params: [
      "ParamJump"
    ],
    fade: p => {
      return 0.87 + 0.012 * p.ParamJump;
    }
  });
  tail(rig);
}

/** 随生长改变肩宽和身长，胸毛与腹部各自随呼吸变形。 */
export function torso({
  add, dog
}) {
  const opts = {
    parent: "Torso",
    params: [
      "ParamBreath",
      "ParamRest",
      "ParamRun",
      "ParamGrow",
      "ParamStretch"
    ],
    rows: 5,
    columns: 5,
    warp: (x, y, p) => {
      const tuck = Math.max(0, 1 - (x / 48) ** 2) * Math.max(0, y / 53);

      return [
        x * (1 + 0.036 * p.ParamBreath + 0.19 * p.ParamRest + (dog ? 0.23 : 0.35) * p.ParamRun + 0.1 * p.ParamGrow + 0.17 * p.ParamStretch),
        y * (1 + 0.024 * p.ParamBreath - 0.35 * p.ParamRest - 0.22 * p.ParamRun - 0.15 * p.ParamStretch) + p.ParamBreath - 3 * p.ParamGrow - (dog ? 0 : 10 * tuck * p.ParamRun)
      ];
    }
  };

  const box = [
    -61,
    -57,
    122,
    115
  ];

  const d = "M-54 9 C-57 -29 -33 -50 0 -50 C37 -50 53 -28 54 10 C54 46 31 53 0 53 C-40 53 -55 43 -54 9Z";

  add("Base_Body", box, `<path d="${d}" fill="url(#base)" stroke="${line}" stroke-width="3.3"/>`, opts);
  const marks = {
    Stripes: "M-41 -29 Q-36 31 -29 -39Z M-24 -42 Q-16 31 -5 -48Z M0 -48 Q8 19 17 -46Z",
    Spots: "M-48 -4 a12 11 0 1 0 24 0 a12 11 0 1 0 -24 0 M-22 -20 a14 14 0 1 0 28 0 a14 14 0 1 0 -28 0",
    Patch: "M-49 -10 Q-40 -50 0 -48 Q33 -49 47 -17 Q4 3 -16 -12 Q-32 18 -49 3Z"
  };

  for (const [
    type,
    path
  ] of Object.entries(marks)) {
    const param = `Param${type}`;

    add(`Ink_Back${type}`, box, `<path d="${path}" fill="url(#ink)"/>`, {
      ...opts,
      params: [
        ...opts.params,
        param,
        "ParamSeed"
      ],
      fade: p => {
        return p[param];
      },
      warp: (x, y, p) => {
        return opts.warp(x + (1 - Math.abs(x) / 61) * p.ParamSeed * 7, y, p);
      }
    });
  }

  add("Belly_Body", box, "<path d=\"M-48 19 Q-28 -13 7 -8 Q51 -4 49 25 Q43 52 2 52 Q-46 52 -48 19\" fill=\"url(#belly)\"/>", opts);
  add(
      "BodyLight",
      box,
      `<path d="${d}" stroke="${line}" stroke-width="1.45" fill="url(#shade)"/>${hairs("body", d, box, x => {
        return 1.57 - 0.013 * x;
      })}`,
      opts
  );
}

/** 将胸毛单独放在两只前爪的上方。 */
export function chest({
  add, dog
}) {
  const opts = {
    parent: "Torso",
    params: [
      "ParamBreath",
      "ParamFluff",
      "ParamRun",
      "ParamRest"
    ],
    columns: 4,
    rows: 4,
    warp: (x, y, p) => {
      return [
        x * (0.87 + 0.13 * p.ParamFluff - 0.22 * p.ParamRun) + 7 + (dog ? 24 : 35) * p.ParamRun,
        y * (1 - 0.2 * p.ParamRest) + 3 * p.ParamBreath
      ];
    }
  };

  const d = "M-35 -36 Q0 -53 36 -31 Q40 -8 29 -3 L32 1 Q29 6 22 7 Q15 17 5 15 L1 23 L-7 16 Q-26 14 -26 6 L-32 5 L-30 0 Q-39 -7 -35 -36";

  const box = [
    -42,
    -49,
    84,
    77
  ];

  add("Chest_Bib", box, `<path d="${d}" fill="url(#chest)"/>`, opts);
  add(
      "Ruff",
      box,
      `<path d="${d}" fill="url(#shade)"/><path d="M-23 -4 Q-11 5 -4 2 Q8 10 23 -4 Q9 6 1 -4 Q-10 0 -23 -4" fill="white" opacity=".65"/>`,
      opts
  );
}
