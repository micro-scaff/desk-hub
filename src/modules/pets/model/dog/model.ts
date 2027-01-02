/** 布丁的分龄骨架和动作装配。 */
import bind from "../rig/bind";
import action from "./motion/action";
import roll from "./motion/roll";
import illustrate from "./motion/illustrate";
import project from "./rig/parts";
import definition from "./definition";
import sample from "./motion/sample";
import stages from "./stages";
import transition from "./motion/transition";

const model = bind({
  kind: definition.skeleton,
  action,
  roll,
  illustrate,
  rates: stages.rates,
  sample,
  transition,
  project
});

export default model;
