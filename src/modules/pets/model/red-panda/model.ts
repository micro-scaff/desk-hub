/** 小熊猫的分龄骨架和动作装配。 */
import bind from "../rig/bind";
import action from "./motion/action";
import roll from "./motion/roll";
import illustrate from "./motion/illustrate";
import project from "../rig/forest/parts";
import definition from "./definition";
import sample from "./motion/sample";
import stages from "./stages";
import toy from "./toy";

const model = bind({
  kind: definition.skeleton,
  action,
  roll,
  illustrate,
  rates: stages.rates,
  sample,

  /**
   * 用本物种的玩具握点约束四肢。
   * @param p 合并外观后的关节参数。
   * @returns 完整的图层投影。
   */
  project: p => {
    return project(p, definition, toy);
  }
});

export default model;
