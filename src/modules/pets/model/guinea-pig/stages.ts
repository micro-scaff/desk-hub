/** 豚鼠的三阶段体型与试播节奏，依次为幼年、成长和成年。 */
const stages = {
  rates: [
    1.1,
    1,
    0.922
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
    0.88,
    .96,
    1
  ],
  torso: [
    .957,
    1,
    1.085
  ],
  tail: [
    0.939,
    .98,
    1.02
  ]
} as const;

export default stages;
