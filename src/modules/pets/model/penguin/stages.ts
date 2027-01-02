/** 企鹅的三阶段体型与试播节奏，依次为幼年、成长和成年。 */
const stages = {
  rates: [
    1.14,
    1,
    0.883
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
    0.84,
    .96,
    1
  ],
  torso: [
    .957,
    1,
    1.055
  ],
  tail: [
    0.898,
    .98,
    1.06
  ]
} as const;

export default stages;
