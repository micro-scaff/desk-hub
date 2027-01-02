/** 雪貂的三阶段体型与试播节奏，依次为幼年、成长和成年。 */
const stages = {
  rates: [
    1.21,
    1,
    0.814
  ],
  eyes: [
    0.965,
    0.92,
    0.86
  ],
  eyelids: [
    0.825,
    0.75,
    0.655
  ],
  ears: [
    0.77,
    .96,
    1
  ],
  torso: [
    .957,
    1,
    1.065
  ],
  tail: [
    0.877,
    .98,
    1.08
  ]
} as const;

export default stages;
