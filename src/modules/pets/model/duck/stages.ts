/** 鸭子的三阶段体型与试播节奏，依次为幼年、成长和成年。 */
const stages = {
  rates: [
    1.15,
    1,
    0.873
  ],
  eyes: [
    0.985,
    0.94,
    0.88
  ],
  eyelids: [
    0.905,
    0.83,
    0.735
  ],
  ears: [
    0.74,
    .96,
    1
  ],
  torso: [
    .957,
    1,
    1.075
  ],
  tail: [
    0.908,
    .98,
    1.05
  ]
} as const;

export default stages;
