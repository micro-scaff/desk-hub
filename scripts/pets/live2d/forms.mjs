/** 定义所有可编辑参数。位移以画幅像素计，角度以顺时针为正。 */
export default function forms(dog) {
  const parameters = {};

  const axis = (id, keys, value = 0) => {
    parameters[id] = {
      keys,
      default: value
    };
  };

  for (const id of [
    "ParamAngleX",
    "ParamAngleY",
    "ParamEyeBallX",
    "ParamEyeBallY",
    "ParamTail",
    "ParamTailTip",
    "ParamEarL",
    "ParamEarR",
    "ParamSpring",
    "ParamBreath",
    "ParamRoll",
    "ParamSeed",
    "ParamTailLag"
  ]) {
    axis(id, [
      -1,
      0,
      1
    ]);
  }

  for (const id of [
    "ParamRun",
    "ParamRest",
    "ParamStretch",
    "ParamBlush",
    "ParamFluff",
    "ParamSmile",
    "ParamPlay",
    "ParamFeed",
    "ParamReach",
    "ParamGrow"
  ]) {
    axis(id, [
      0,
      1
    ]);
  }

  for (const id of [
    "ParamEyeLOpen",
    "ParamEyeROpen"
  ]) {
    axis(id, [
      0,
      0.23,
      1
    ], 1);
  }

  parameters.ParamFluff.default = 1;
  axis("ParamMouthOpenY", [
    0,
    0.24,
    1
  ], dog ? 0.56 : 0);
  axis("ParamTongue", [
    0,
    0.24,
    1
  ], dog ? 0.49 : 0);
  axis("ParamStripes", [
    0,
    1
  ], dog ? 0 : 0.68);
  axis("ParamPatch", [
    0,
    1
  ], dog ? 0.68 : 0);
  axis("ParamSpots", [
    0,
    1
  ]);
  axis("ParamHeadX", [
    -46,
    50
  ]);
  axis("ParamHeadY", [
    -15,
    86
  ]);
  axis("ParamAngleZ", [
    -45,
    45
  ]);
  axis("ParamHeadScale", [
    0.64,
    1.06
  ], 1);
  axis("ParamJump", [
    -20,
    10
  ]);
  axis("ParamBob", [
    -10,
    10
  ]);
  axis("ParamPitch", [
    -24,
    24
  ]);
  axis("ParamBallX", [
    0,
    1
  ]);
  axis("ParamBallY", [
    0,
    1
  ]);

  for (const id of [
    "FL",
    "FR",
    "HL",
    "HR"
  ]) {
    axis(`ParamStep${id}`, [
      -56,
      56
    ]);
    axis(`ParamLift${id}`, [
      0,
      48
    ]);
    axis(`ParamTilt${id}`, [
      -75,
      75
    ]);
  }

  const bones = [];

  const layers = [];

  function bone(id, parent, params, form) {
    bones.push({
      id,
      parent,
      params,
      form
    });
  }

  function add(id, box, svg, options = {}) {
    layers.push({
      id,
      box,
      svg,
      ...options
    });
  }

  bone("Root", undefined, [
    "ParamJump"
  ], p => {
    return {
      x: 0,
      y: p.ParamJump
    };
  });
  bone("Torso", "Root", [
    "ParamRun",
    "ParamRest",
    "ParamBob",
    "ParamPitch",
    "ParamStretch"
  ], p => {
    return {
      x: 122 - (dog ? 11 : 3) * p.ParamRun - 7 * p.ParamStretch,
      y: 179 - (dog ? 16 : 17) * p.ParamRun + 24 * p.ParamRest + p.ParamBob,
      angle: p.ParamPitch
    };
  });
  bone("Head", "Root", [
    "ParamHeadX",
    "ParamHeadY",
    "ParamAngleZ",
    "ParamHeadScale"
  ], p => {
    return {
      x: 134 + p.ParamHeadX,
      y: 102 + p.ParamHeadY,
      angle: p.ParamAngleZ,
      scale: p.ParamHeadScale
    };
  });
  bone("Face", "Head", [
    "ParamAngleX",
    "ParamAngleY",
    ...dog ? [] : [
      "ParamRun"
    ]
  ], p => {
    return {
      x: 2 + 19 * p.ParamAngleX + (dog ? 0 : 9 * p.ParamRun),
      y: 7 + 13 * p.ParamAngleY,
      scale: 1 - 0.07 * Math.abs(p.ParamAngleX)
    };
  });

  return {
    dog,
    parameters,
    layers,
    bones,
    bone,
    add
  };
}
