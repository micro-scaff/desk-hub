import hairs from "./fur.mjs";

const line = "#693831";

/** 在肩髋与脚掌之间弯折网格，着地段的脚掌严格对齐路线时钟。 */
export default function leg({
  add, bone
}, id) {
  const fore = id.startsWith("F");

  const near = id.endsWith("L");

  const side = near ? -1 : 1;

  const step = `ParamStep${id}`;

  const lift = `ParamLift${id}`;

  const tilt = `ParamTilt${id}`;

  const params = [
    "ParamRun",
    step,
    lift,
    "ParamRest"
  ];

  const foot = p => {
    const run = p.ParamRun;

    const x = fore ? 132 + side * 22 : 124 + side * 51;

    const travel = (fore ? 153 : 78) + side * 6;

    return {
      x: x + (travel - x) * run + p[step],
      y: (fore ? 227 : 218) + (fore ? 0 : 8) * run - (near ? 0 : 6) * run - p[lift] + (fore ? 1 : 6) * p.ParamRest
    };
  };

  const opts = {
    parent: "Root",
    params: [
      ...params,
      "ParamBob",
      "ParamGrow"
    ],
    columns: 4,
    rows: 7,
    warp: (x, y, p) => {
      const t = Math.min(1, Math.max(0, y / 63));

      const mid = Math.sin(t * Math.PI);

      const f = foot(p);

      const jointX = fore ? 130 + side * 23 : 123 + side * 36;

      const hip = fore ? 148 + side * 6 : 79 + side * 7;

      const a = jointX + (hip - jointX) * p.ParamRun;

      const b = (fore ? 159 : 166) - 12 * p.ParamRun + 27 * p.ParamRest + p.ParamBob;

      const bend = mid * ((fore ? -1 : 1) * (3 + (15 * p[lift]) / 48) + (fore ? 0 : side * 10 * (1 - p.ParamRun)));

      const width = (fore ? 1 : 1.39 - 0.36 * p.ParamRun) * (1 + 0.08 * p.ParamGrow);

      return [
        a + (f.x - a) * t + x * width + bend,
        b + ((f.y - b) * y) / 63
      ];
    }
  };

  const shape = "M-17 4 Q-19 -13 -1 -13 Q19 -14 18 6 Q19 19 14 34 L12 62 Q-1 71 -12 61 Q-13 39 -16 25 Q-21 14 -17 4";

  const box = [
    -23,
    -17,
    46,
    89
  ];

  add(`Base_Leg${id}`, box, `<path d="${shape}" fill="url(#base)" stroke="${line}" stroke-width="2.5"/>`, opts);
  add(
      `Shin${id}`,
      box,
      `<path d="${shape}" fill="url(#shade)" stroke="${line}" stroke-width="1.1"/>${hairs(`leg${ id}`, shape, box, x => {
        return 1.57 - 0.017 * x;
      })}
    <path d="M-12 39 Q-16 22 -10 13 L-10 22 L-6 19 Q-12 27 -12 39" fill="#fff5d5" opacity=".52"/>
    ${near ? "" : `<path d="${shape}" fill="#6f373a" opacity=".13"/>`}`,
      opts
  );
  const parent = `Paw${id}`;

  bone(parent, "Root", [
    ...params,
    tilt
  ], p => {
    return {
      ...foot(p),
      angle: p[tilt],
      scale: 1 - 0.13 * p.ParamRun
    };
  });
  const pad = "M-17 3 C-17 -6 -11 -13 -6 -12 Q-1 -16 6 -12 Q17 -10 18 3 Q18 14 0 14 Q-18 14 -17 3";

  const rect = [
    -22,
    -18,
    45,
    37
  ];

  add(`Paws_Foot${id}`, rect, `<path d="${pad}" fill="url(#paws)" stroke="${line}" stroke-width="2.7"/>`, {
    parent
  });
  add(
      `PawLight${id}`,
      rect,
      `<path d="${pad}" fill="url(#shade)" stroke="${line}" stroke-width="1.25"/><path d="M-12 -5 Q-10 -10 -5 -10 Q-6 -6 -12 -5" fill="white" opacity=".9"/>
    <path d="M-6 12 Q-9 8 -6 4 M6 12 Q3 8 6 4" stroke="#a06044" stroke-width="1.45" fill="none"/>`,
      {
        parent
      }
  );
  const beans =
    "<g fill=\"#ef9587\" stroke=\"#cd6e69\" stroke-width=\".7\"><path d=\"M-8 6 Q-8 2 0 -1 Q7 0 8 6 C7 11 3 8 0 9 Q-8 10 -8 6\"/><ellipse cx=\"-10\" cy=\"-3\" rx=\"2.5\" ry=\"3\"/><ellipse cx=\"10\" cy=\"-3\" rx=\"2.5\" ry=\"3\"/><ellipse cx=\"0\" cy=\"-7\" rx=\"3\" ry=\"3.3\"/></g><ellipse cx=\"-2\" cy=\"3\" rx=\"1.8\" ry=\"1.1\" fill=\"#ffe7d4\"/>";

  add(`Pads${id}`, rect, beans, {
    parent,
    params: [
      "ParamRun",
      "ParamRoll",
      "ParamReach"
    ],
    fade: p => {
      return fore ? Math.max(Math.abs(p.ParamRoll), near ? 0 : p.ParamReach) : 1 - p.ParamRun;
    }
  });
}
