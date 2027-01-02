/** 约束每种骨架可绑定的造型与动作。 */
import type TSkeleton from "./TSkeleton";

interface IAnatomy {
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
 * 限制几何函数可处理的身体结构，各模型自身只能引用本物种。
 * @typeParam S 骨架名称，省略时包含所有骨架。
 */
type TKind<S extends TSkeleton | keyof IAnatomy = TSkeleton> = S extends keyof IAnatomy ? IAnatomy[S] : S;

export type { TKind as default };
