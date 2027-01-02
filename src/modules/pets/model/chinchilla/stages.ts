/** 龙猫的三阶段体型与试播节奏，依次为幼年、成长和成年。 */
const stages = {
  rates: [
    1.14,
    1,
    0.883
  ],
  eyes: [
    0.995,
    0.95,
    0.89
  ],
  eyelids: [
    0.935,
    0.86,
    0.765
  ],
  ears: [
    0.82,
    .96,
    1
  ],
  torso: [
    .957,
    1,
    1.06
  ],
  tail: [
    0.835,
    .98,
    1.12
  ]
} as const;

export default stages;
