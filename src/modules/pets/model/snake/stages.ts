/** 小蛇的三阶段体型与试播节奏，依次为幼年、成长和成年。 */
const stages = {
  rates: [
    1.15,
    1,
    0.873
  ],
  eyes: [
    0.965,
    0.92,
    0.86
  ],
  eyelids: [
    0.925,
    0.85,
    0.755
  ],
  ears: [
    0.79,
    .96,
    1
  ],
  torso: [
    .957,
    1,
    1.04
  ],
  tail: [
    0.898,
    .98,
    1.06
  ]
} as const;

export default stages;
