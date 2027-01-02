/** 小熊猫的三阶段体型与试播节奏，依次为幼年、成长和成年。 */
const stages = {
  rates: [
    1.11,
    1,
    0.912
  ],
  eyes: [
    0.985,
    0.94,
    0.88
  ],
  eyelids: [
    0.885,
    0.81,
    0.715
  ],
  ears: [
    0.82,
    .96,
    1
  ],
  torso: [
    .957,
    1,
    1.08
  ],
  tail: [
    0.861,
    .98,
    1.095
  ]
} as const;

export default stages;
