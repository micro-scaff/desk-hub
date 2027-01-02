/** 水豚的三阶段体型与试播节奏，依次为幼年、成长和成年。 */
const stages = {
  rates: [
    1.08,
    1,
    0.942
  ],
  eyes: [
    0.935,
    0.89,
    0.83
  ],
  eyelids: [
    0.755,
    0.68,
    0.585
  ],
  ears: [
    0.83,
    .96,
    1
  ],
  torso: [
    .957,
    1,
    1.095
  ],
  tail: [
    0.908,
    .98,
    1.05
  ]
} as const;

export default stages;
