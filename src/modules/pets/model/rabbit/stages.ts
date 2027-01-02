/** 兔兔的三阶段体型与试播节奏，依次为幼年、成长和成年。 */
const stages = {
  rates: [
    1.16,
    1,
    0.863
  ],
  eyes: [
    0.995,
    0.95,
    0.89
  ],
  eyelids: [
    0.865,
    0.79,
    0.695
  ],
  ears: [
    0.73,
    .96,
    1
  ],
  torso: [
    .957,
    1,
    1.07
  ],
  tail: [
    0.866,
    .98,
    1.09
  ]
} as const;

export default stages;
