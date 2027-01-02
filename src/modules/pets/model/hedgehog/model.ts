/** 刺猬的分龄骨架和动作装配。 */
import bind from "../rig/bind";
import action from "./motion/action";
import roll from "./motion/roll";
import illustrate from "./motion/illustrate";
import project from "../rig/burrow/parts";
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
   * 在本物种的骨架上装配玩具图层。
   * @param p 当前动作和外观参数。
   * @returns 供网格装配的完整图层。
   */
  project: p => {
    return project(p, definition, toy);
  }
});

export default model;
