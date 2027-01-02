/** 仓鼠的三阶段体型与试播节奏，依次为幼年、成长和成年。 */
const stages = {
  rates: [
    1.18,
    1,
    0.844
  ],
  eyes: [
    0.935,
    0.89,
    0.83
  ],
  eyelids: [
    0.925,
    0.85,
    0.755
  ],
  ears: [
    0.81,
    .96,
    1
  ],
  torso: [
    .957,
    1,
    1.05
  ],
  tail: [
    0.918,
    .98,
    1.04
  ]
} as const;

export default stages;
