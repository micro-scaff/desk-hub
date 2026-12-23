import config from "../../../../conf/pets.json" with { type: "json" };

const {
  actions, stages
} = config;

/**
 * 养成结算、日常使用、档案校验和进度界面共用的配置。
 */
const petRules = {
  ...config,
  growing: stages[1].minXp,
  adult: stages[2].minXp,
  activeDays: stages[2].minActiveDays,
  playFullness: -actions.play.changes.fullness,
  playEnergy: -actions.play.changes.energy
};

export default petRules;
