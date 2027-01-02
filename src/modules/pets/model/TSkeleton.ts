/** 每个图鉴 ID 对应独立的骨架和三套阶段图集。 */

/** 注册表穷举这些物种，以便构建时发现缺失的动作或模型。 */
type TSkeleton = "cat"
  | "dog"
  | "rabbit"
  | "hamster"
  | "guinea-pig"
  | "chinchilla"
  | "parrot"
  | "turtle"
  | "hedgehog"
  | "ferret"
  | "squirrel"
  | "sugar-glider"
  | "duck"
  | "chick"
  | "fox"
  | "red-panda"
  | "capybara"
  | "penguin"
  | "snake";

export type { TSkeleton as default };
