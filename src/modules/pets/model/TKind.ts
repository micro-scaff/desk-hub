/** 约束每种骨架可绑定的造型与动作。 */
import type TSkeleton from "./TSkeleton";

interface ITemplates {
  cat: "cat";
  companion: "dog";
  small: "rabbit" | "hamster" | "guinea-pig" | "chinchilla";
  parrot: "parrot";
  turtle: "turtle";
  burrow: "hedgehog" | "capybara";
  forest: "ferret" | "fox" | "red-panda";
  canopy: "squirrel" | "sugar-glider";
  waddle: "duck" | "chick" | "penguin";
  snake: "snake";
}

/**
 * 取骨架支持的造型或动作模板，模板可被多个宠物 ID 引用。
 * @typeParam S 骨架名称，省略时包含所有骨架。
 */
type TKind<S extends TSkeleton = TSkeleton> = ITemplates[S];

export type { TKind as default };
