/** 小龟的三阶段体型与试播节奏，依次为幼年、成长和成年。 */
const stages = {
  rates: [
    1.09,
    1,
    0.932
  ],
  eyes: [
    0.985,
    0.94,
    0.88
  ],
  eyelids: [
    0.915,
    0.84,
    0.745
  ],
  ears: [
    0.78,
    .96,
    1
  ],
  torso: [
    .957,
    1,
    1.035
  ],
  tail: [
    0.939,
    .98,
    1.02
  ]
} as const;

export default stages;
