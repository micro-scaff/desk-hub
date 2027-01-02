/** 布丁的三阶段体型与试播节奏，依次为幼年、成长和成年。 */
const stages = {
  rates: [
    1.13,
    1,
    0.893
  ],
  eyes: [
    0.955,
    0.91,
    0.85
  ],
  eyelids: [
    0.965,
    0.89,
    0.795
  ],
  ears: [
    0.8,
    .96,
    1
  ],
  torso: [
    .957,
    1,
    1.06
  ],
  tail: [
    0.898,
    .98,
    1.06
  ]
} as const;

export default stages;
