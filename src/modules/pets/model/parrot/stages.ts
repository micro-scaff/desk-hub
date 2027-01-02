/** 鹦鹉的三阶段体型与试播节奏，依次为幼年、成长和成年。 */
const stages = {
  rates: [
    1.12,
    1,
    0.902
  ],
  eyes: [
    0.935,
    0.89,
    0.83
  ],
  eyelids: [
    0.875,
    0.8,
    0.705
  ],
  ears: [
    0.78,
    .96,
    1
  ],
  torso: [
    .957,
    1,
    1.04
  ],
  tail: [
    0.877,
    .98,
    1.08
  ]
} as const;

export default stages;
