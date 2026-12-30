import hairs from "./fur.mjs";

const line = "#693831";

// 猫的前肘向后折，后膝向前、跗关节再向后折。脚踝始终接在脚掌后半部。
function catLimb(x, y, p, fore, side, paw, raised, travel) {
  const t = Math.min(1, Math.max(0, y / 63));

  const rootX = (fore ? 158 : 78) + side * 5 + (fore ? 0.21 : 0.13) * travel;

  const rootY = (fore ? 164 : 163) + p.ParamBob;

  const ankle = paw.x - 3;

  const knee = Math.sin(Math.PI * t) * (1 - t);

  const hock = Math.sin(2 * Math.PI * t);

  const bend = fore ? -knee * (13 + raised * 0.75) : knee * (7 + raised * 0.31) + hock * (4.4 + travel * 0.07 + raised * 0.18);

  const reach = (ankle - rootX) * t;

  const width = (fore ? 0.98 : 1.39 - 0.48 * t) * (1 + 0.07 * p.ParamGrow);

  return [
    rootX + reach + bend + x * width,
    rootY + (paw.y - 3 - rootY) * y / 63 - x * (ankle - rootX) * Math.sin(t * Math.PI) / 118
  ];
}

/**
 * 在肩髋与脚掌之间弯折网格，着地段的脚掌严格对齐路线时钟。
 * @param rig 当前物种的骨骼和图层构造器。
 * @param id 前后与左右的足部代号。
 * @param behind 是否仅补绘侧身时由躯干遮挡的远侧前腿。
 * @returns {void} 无返回值。
 */
export default function leg(rig, id, behind = false) {
  const {
    add, bone, dog
  } = rig;

  const fore = id.startsWith("F");

  const near = id.endsWith("L");

  const side = near ? -1 : 1;

  const step = `ParamStep${id}`;

  const lift = `ParamLift${id}`;

  const tilt = `ParamTilt${id}`;

  const travel = dog ? (fore ? 153 : 78) + side * 6 : (fore ? 170 : 69) + side * 5;

  const ground = dog ? (fore ? 227 : 226) - (near ? 0 : 6) : (near ? 228 : 219);

  const params = [
    "ParamRun",
    step,
    lift,
    "ParamRest"
  ];

  const foot = p => {
    const run = p.ParamRun;

    const x = fore ? 132 + side * 22 : 124 + side * 51;

    const seated = fore ? 227 : 218;

    return {
      x: x + (travel - x) * run + p[step],
      y: seated + (ground - seated) * run - p[lift] + (fore ? 1 : 6) * p.ParamRest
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
    rows: dog ? 7 : 11,
    fade: p => {
      return !dog && id === "FR" ? (behind ? p.ParamRun : 1 - p.ParamRun) : 1;
    },
    warp: (x, y, p) => {
      const f = foot(p);

      if (!dog && p.ParamRun) {
        return catLimb(x, y, p, fore, side, f, p[lift], p[step]);
      }

      const t = Math.min(1, Math.max(0, y / 63));

      const mid = Math.sin(t * Math.PI);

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

  const name = behind ? "FarFR" : id;

  const merge = !dog && near;

  if (!dog && !behind) {

    // 脚掌抬起时，投影留在地面并减淡。
    add(`Contact${id}`, [
      -22,
      -6,
      44,
      12
    ], "<ellipse rx=\"21\" ry=\"5\" fill=\"url(#shadow)\"/>", {
      params: [
        "ParamRun",
        step,
        lift
      ],
      warp: (x, y, p) => {
        return [
          travel + p[step] + x,
          ground + 10 + y
        ];
      },
      fade: p => {
        return p.ParamRun * (1 - p[lift] / 48) * (near ? 0.9 : 0.5);
      }
    });
  }

  const edge = merge ? "M18 6 Q19 19 14 34 L12 62 Q-1 71 -12 61 Q-13 39 -16 25 Q-21 14 -17 4" : shape;

  const contour = merge ? `url(#taper${id})` : line;

  const taper = merge ? `<linearGradient id="taper${id}" gradientUnits="userSpaceOnUse" x1="0" y1="4" x2="0" y2="27">
    <stop stop-color="${line}" stop-opacity="0"/><stop offset="1" stop-color="${line}"/></linearGradient>` : "";

  add(`Base_Leg${name}`, box, `${taper}<path d="${shape}" fill="url(#base)"/><path d="${edge}" fill="none" stroke="${contour}" stroke-width="2.5"/>`, opts);
  add(
      `Shin${name}`,
      box,
      `<path d="${shape}" fill="url(#shade)"/><path d="${edge}" fill="none" stroke="${contour}" stroke-width="1.1"/>${hairs(`leg${name}`, shape, box, x => {
        return 1.57 - 0.017 * x;
      })}
    <path d="M-12 39 Q-16 22 -10 13 L-10 22 L-6 19 Q-12 27 -12 39" fill="#fff5d5" opacity=".52"/>
    ${near ? "" : `<path d="${shape}" fill="#6f373a" opacity=".13"/>`}`,
      opts
  );

  if (behind) {
    return;
  }

  if (merge) {
    add(`Joint${id}`, box, `<path d="M-17 20 Q-20 11 -17 4 Q-19 -13 -1 -13 Q19 -14 18 6 Q18 14 17 18" fill="none" stroke="${line}" stroke-width="2.5"/>`, {
      ...opts,
      fade: p => {
        return 1 - p.ParamRun;
      }
    });
  }

  const parent = `Paw${id}`;

  bone(parent, "Root", [
    ...params,
    tilt
  ], p => {
    return {
      ...foot(p),
      angle: p[tilt],
      scale: 1 - (dog ? 0.13 : 0.19) * p.ParamRun
    };
  });
  const pad = "M-17 3 C-17 -6 -11 -13 -6 -12 Q-1 -16 6 -12 Q17 -10 18 3 Q18 14 0 14 Q-18 14 -17 3";

  const rect = [
    -22,
    -18,
    45,
    37
  ];

  const toes = dog ? {
    parent
  } : {
    parent,
    params: [
      "ParamRun"
    ],
    warp: (x, y, p) => {
      return [
        x + 0.14 * y * p.ParamRun,
        y + (13 - y) * 0.18 * p.ParamRun
      ];
    }
  };

  add(`Paws_Foot${id}`, rect, `<path d="${pad}" fill="url(#paws)" stroke="${line}" stroke-width="2.7"/>`, toes);
  add(
      `PawLight${id}`,
      rect,
      `<path d="${pad}" fill="url(#shade)" stroke="${line}" stroke-width="1.25"/><path d="M-12 -5 Q-10 -10 -5 -10 Q-6 -6 -12 -5" fill="white" opacity=".9"/>
    <path d="M-6 12 Q-9 8 -6 4 M6 12 Q3 8 6 4" stroke="#a06044" stroke-width="1.45" fill="none"/>`,
      toes
  );

  if (!dog && !near) {
    add(`PawShade${id}`, rect, `<path d="${pad}" fill="#6d3836"/>`, {
      ...toes,
      fade: p => {
        return p.ParamRun * 0.21;
      }
    });
  }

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
