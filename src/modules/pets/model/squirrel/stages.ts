/** 松鼠的三阶段体型与试播节奏，依次为幼年、成长和成年。 */
const stages = {
  rates: [
    1.18,
    1,
    0.844
  ],
  eyes: [
    0.945,
    0.9,
    0.84
  ],
  eyelids: [
    0.885,
    0.81,
    0.715
  ],
  ears: [
    0.8,
    .96,
    1
  ],
  torso: [
    .957,
    1,
    1.05
  ],
  tail: [
    0.835,
    .98,
    1.008
  ]
} as const;

export default stages;
