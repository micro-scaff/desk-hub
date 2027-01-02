/** 小鸡的三阶段体型与试播节奏，依次为幼年、成长和成年。 */
const stages = {
  rates: [
    1.21,
    1,
    0.814
  ],
  eyes: [
    1.005,
    0.96,
    0.9
  ],
  eyelids: [
    0.875,
    0.8,
    0.705
  ],
  ears: [
    0.7,
    .96,
    1
  ],
  torso: [
    .957,
    1,
    1.065
  ],
  tail: [
    0.835,
    .98,
    1.12
  ]
} as const;

export default stages;
