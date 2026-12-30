function eye({
  add, bone, dog
}, s) {
  const side = s < 0 ? "L" : "R";

  const lid = `ParamEye${side}Open`;

  const parent = `Eye${side}`;

  const x = s * (dog ? 29 : 31);

  const far = !dog && s > 0;

  bone(parent, "Face", [
    "ParamAngleX",
    ...far ? [
      "ParamRun"
    ] : []
  ], p => {
    return {
      x: x - s * 4 * Math.abs(p.ParamAngleX) - (far ? 6 * p.ParamRun : 0),
      y: 0,
      scale: 1 - 0.12 * Math.max(0, p.ParamAngleX * s) - (far ? 0.09 * p.ParamRun : 0)
    };
  });
  const opts = {
    parent,
    params: [
      lid
    ],
    rows: 4,
    columns: 4,
    warp: (a, b, p) => {
      return [
        a,
        4 + (b - 4) * (0.03 + 0.97 * p[lid])
      ];
    },
    fade: p => {
      return Math.min(1, p[lid] * 5);
    }
  };

  const box = [
    -19,
    -21,
    38,
    43
  ];

  const shape = "M-14 -1 C-14 -22 14 -22 14 -1 C14 10 10 16 0 16 C-10 16 -14 10 -14 -1";

  add(
      `Lash${side}`,
      box,
      `<path d="${shape}" stroke="#492a30" stroke-width="4.5" fill="#fff9e9"/>
    <path transform="scale(${s} 1)" d="M-11 -11 Q1 -23 12 -12 Q15 -9 18 -13 Q17 -6 12 -6" fill="#40232c"/>`,
      opts
  );
  const pupil = {
    ...opts,
    params: [
      lid,
      "ParamEyeBallX",
      "ParamEyeBallY"
    ],
    warp: (a, b, p) => {
      return opts.warp(a + 2.6 * p.ParamEyeBallX, b + 1.9 * p.ParamEyeBallY, p);
    }
  };

  add(`Eyes_Iris${side}`, box, "<ellipse rx=\"12.2\" ry=\"15\" cy=\"-1\" fill=\"url(#eyes)\"/>", pupil);
  add(
      `Spark${side}`,
      box,
      `<ellipse rx="12.3" ry="15.2" cy="-1.4" fill="url(#pupil)"/>
    <path d="M-11 5 Q-1 13 11 5 C6 17 -8 16 -11 5" fill="${dog ? "#ffb253" : "#8ff5bd"}" opacity=".58"/>
    <ellipse rx="${dog ? 8.5 : 7.4}" ry="10.2" cy="-2.3" fill="#241c28"/>
    <ellipse rx="9.8" ry="6.5" cy="-7.4" fill="url(#gloss)" opacity=".89"/>
    <path d="M-10 8 Q-2 17 9 8 Q-2 16 -10 8" fill="#faffd2" opacity=".77"/>
    <circle cx="-5" cy="-8" r="4.2" fill="#fff"/>
    <circle cx="6.4" cy="5" r="2.15" fill="#fff9e1"/>
    <circle cx="-2" cy="11" r=".95" fill="white"/>
    <circle cx="2" cy="10" r=".8" fill="white"/>`,
      pupil
  );
  add(`Closed${side}`, box, "<path d=\"M-13 4 Q-1 -6 13 4\" fill=\"none\" stroke=\"#512c31\" stroke-width=\"3.6\"/>", {
    parent,
    params: [
      lid
    ],
    fade: p => {
      return Math.max(0, 1 - 4.6 * p[lid]);
    }
  });

  if (dog) {
    add(`Biscuit${side}`, [
      -16,
      -32,
      32,
      17
    ], "<path d=\"M-11 -21 Q-7 -33 4 -26 Q11 -20 2 -21 Q-7 -17 -11 -21\" fill=\"#fff6d9\" opacity=\".84\"/>", {
      parent,
      warp: (a, b) => {
        return [
          s * a,
          b
        ];
      }
    });
  }

  add(`Brow${side}`, [
    -15,
    -31,
    30,
    17
  ], "<path d=\"M-10 -22 Q-4 -31 8 -24 Q-1 -26 -10 -22\" fill=\"#75372d\" opacity=\".8\"/>", {
    parent,
    params: [
      "ParamSmile"
    ],
    fade: () => {
      return (dog ? 0.12 : 1);
    },
    warp: (a, b, p) => {
      return [
        s * a,
        b - 2 * p.ParamSmile
      ];
    }
  });
}

/** 眼睑和瞳孔分别驱动，舌头从上唇后伸出。 */
export default function face(rig) {
  const {
    dog, add
  } = rig;

  const parent = "Face";

  const blush = "<ellipse cx=\"-43\" cy=\"16\" rx=\"19\" ry=\"9\" fill=\"url(#blush)\"/><ellipse cx=\"43\" cy=\"16\" rx=\"19\" ry=\"9\" fill=\"url(#blush)\"/>";

  add("Cheeks", [
    -65,
    3,
    130,
    26
  ], blush, {
    parent,
    params: [
      "ParamBlush"
    ],
    fade: p => {
      return 0.69 + 0.31 * p.ParamBlush;
    }
  });

  for (const s of [
    -1,
    1
  ]) {
    eye(rig, s);
  }

  const muzzle = dog
    ? "M-24 17 C-24 -4 -4 -4 0 -2 C21 -5 30 21 20 29 C13 38 -19 37 -24 25Z"
    : "M-24 19 C-22 8 -11 7 0 7 C17 7 27 17 21 23 C15 33 -18 33 -24 19";

  add("Bib", [
    -32,
    -8,
    64,
    49
  ], `<path d="${muzzle}" fill="#fff5e0"/><path d="${muzzle}" fill="url(#gloss)" opacity=".28"/>`, {
    parent
  });
  add("Mouth", [
    -15,
    13,
    30,
    26
  ], "<path d=\"M-10 16 Q0 14 10 16 C10 42 -10 42 -10 16\" fill=\"#692c35\"/>", {
    parent,
    params: [
      "ParamMouthOpenY"
    ],
    warp: (x, y, p) => {
      return [
        x,
        16 + (y - 16) * p.ParamMouthOpenY
      ];
    },
    fade: p => {
      return Math.min(1, p.ParamMouthOpenY * 5);
    }
  });
  add(
      "Tongue",
      [
        -14,
        14,
        28,
        36
      ],
      `<path d="M-8 19 Q-2 17 8 19 C13 54 -13 54 -8 19" fill="url(#pink)" stroke="#a44550" stroke-width="1.6"/>
    <path d="M0 22 Q1 26 0 33" stroke="#c45660" fill="none" stroke-width="1.5"/>
    <ellipse cx="-3" cy="38" rx="2.1" ry="1.2" fill="#fff" opacity=".55"/>`,
      {
        parent,
        params: [
          "ParamTongue"
        ],
        rows: 4,
        warp: (x, y, p) => {
          return [
            x + (y - 18) ** 2 * 0.004 * p.ParamTongue,
            17 + (y - 17) * p.ParamTongue
          ];
        },
        fade: p => {
          return Math.min(1, p.ParamTongue * 5);
        }
      }
  );
  const nose = dog ? "M-10 8 C-10 1 10 1 10 8 Q9 15 0 16 Q-9 15 -10 8" : "M-6 10 Q-7 6 0 6 Q7 6 6 10 Q3 14 0 14 Q-3 14 -6 10";

  add("Nose_Button", [
    -13,
    0,
    26,
    20
  ], `<path d="${nose}" stroke="#522735" stroke-width="2.6" fill="url(#nose)"/>`, {
    parent
  });
  add(
      "Smile",
      [
        -23,
        0,
        46,
        30
      ],
      `<path d="${nose}" fill="url(#gloss)"/><ellipse cx="-2" cy="${dog ? 6 : 9}" rx="2.4" ry="1.1" fill="#fff4eb"/>
    <path d="M0 15 V17 M-12 17 Q-9 24 0 17 Q9 24 12 17" stroke="#5d2f2e" fill="none" stroke-width="2.2"/>
    <path d="M-17 13h.1 M-15 11h.1 M16 13h.1 M18 11h.1" stroke="#a55543" stroke-width="1.5" opacity=".63"/>`,
      {
        parent,
        params: [
          "ParamSmile"
        ],
        columns: 6,
        rows: 3,
        warp: (x, y, p) => {
          return [
            x,
            y - Math.abs(x) * 0.26 * p.ParamSmile
          ];
        }
      }
  );

  if (!dog) {
    for (const s of [
      -1,
      1
    ]) {
      add(
          s < 0 ? "WhiskerL" : "WhiskerR",
          [
            30,
            9,
            63,
            28
          ],
          "<path d=\"M39 17 Q55 10 89 13 M38 21 Q62 20 86 28 M36 24 Q52 26 65 33\" fill=\"none\" stroke=\"#884935\" stroke-width=\"1.15\" opacity=\".8\"/>",
          {
            parent,
            params: [
              "ParamAngleX",
              "ParamBreath",
              "ParamRun"
            ],
            warp: (x, y, p) => {
              return [
                s * x * (1 - 0.16 * p.ParamAngleX * s - (s > 0 ? 0.19 : 0.07) * p.ParamRun),
                y + 0.04 * (x - 38) * p.ParamBreath
              ];
            }
          }
      );
    }
  }
}
