/** 企鹅的分龄骨架和动作装配。 */
import bind from "../rig/bind";
import action from "./motion/action";
import roll from "./motion/roll";
import illustrate from "./motion/illustrate";
import project from "../rig/waddle/parts";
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
   * 把羽翼和躯干的关节与本物种的玩具组合为一帧。
   * @param p 已叠加外观和动作的参数。
   * @returns 本帧各图层的局部投影。
   */
  project: p => {
    return project(p, definition, toy);
  }
});

export default model;
