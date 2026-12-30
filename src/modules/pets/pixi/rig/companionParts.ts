import body from "./body";
import head from "./head";
import type IPart from "./IPart";
import joint from "./joint";
import leg from "./leg";

/**
 * 将猫狗的动作和外观参数绑定到四肢、躯干与头部。
 * @param dog 是否使用犬类骨骼。
 * @param p 当前姿势。
 * @returns 以图集名称索引的部件。
 */
export default function companionParts(dog: boolean, p: Record<string, number>): Record<string, IPart> {
  const result: Record<string, IPart> = {};

  const root = joint(undefined, 0, p.ParamJump);

  body(result, p, dog, root);

  for (const id of [
    "FL",
    "FR",
    "HL",
    "HR"
  ]) {
    leg(result, p, dog, root, id);
  }

  head(result, p, dog, root);

  return result;
}
