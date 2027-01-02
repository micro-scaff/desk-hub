/** 刺猬的三阶段体型与试播节奏，依次为幼年、成长和成年。 */
const stages = {
  rates: [
    1.16,
    1,
    0.863
  ],
  eyes: [
    0.955,
    0.91,
    0.85
  ],
  eyelids: [
    0.835,
    0.76,
    0.665
  ],
  ears: [
    0.85,
    .96,
    1
  ],
  torso: [
    .957,
    1,
    1.055
  ],
  tail: [
    0.908,
    .98,
    1.05
  ]
} as const;

export default stages;
