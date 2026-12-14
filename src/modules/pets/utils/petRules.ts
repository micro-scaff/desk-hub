/** 成长门槛和玩耍消耗由界面状态、存档校验与互动结算共同使用。 */
const petRules = {
  growing: 40,
  adult: 160,
  playFullness: 12,
  playEnergy: 18
} as const;

export default petRules;
