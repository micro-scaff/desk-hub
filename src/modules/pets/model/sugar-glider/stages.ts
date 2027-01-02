/** 蜜袋鼯的三阶段体型与试播节奏，依次为幼年、成长和成年。 */
const stages = {
  rates: [
    1.13,
    1,
    0.893
  ],
  eyes: [
    0.975,
    0.93,
    0.87
  ],
  eyelids: [
    0.985,
    0.91,
    0.815
  ],
  ears: [
    0.87,
    .96,
    1
  ],
  torso: [
    .957,
    1,
    1.03
  ],
  tail: [
    0.866,
    .98,
    1.09
  ]
} as const;

export default stages;
