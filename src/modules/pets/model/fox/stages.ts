/** 狐狸的三阶段体型与试播节奏，依次为幼年、成长和成年。 */
const stages = {
  rates: [
    1.17,
    1,
    0.853
  ],
  eyes: [
    0.955,
    0.91,
    0.85
  ],
  eyelids: [
    0.805,
    0.73,
    0.635
  ],
  ears: [
    0.77,
    .96,
    1
  ],
  torso: [
    .957,
    1,
    1.055
  ],
  tail: [
    0.877,
    .98,
    1.08
  ]
} as const;

export default stages;
