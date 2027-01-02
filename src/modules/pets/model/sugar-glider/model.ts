/** 蜜袋鼯的分龄骨架和动作装配。 */
import bind from "../rig/bind";
import action from "./motion/action";
import roll from "./motion/roll";
import illustrate from "./motion/illustrate";
import project from "../rig/canopy/parts";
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
   * 将当前物种的抓握点与道具装入同一骨架。
   * @param p 关节与外观参数。
   * @returns 完整的图层投影。
   */
  project: p => {
    return project(p, definition, toy);
  }
});

export default model;
