import type TPetDefinition from "../../species/TPetDefinition";
import body from "./body";
import head from "./head";
import type IPart from "../rig/IPart";
import joint from "../rig/joint";
import leg from "./leg";

/**
 * 将猫狗的动作和外观参数绑定到四肢、躯干与头部。
 * @param p 当前姿势。
 * @param pet 造型及动作模板。
 * @returns 以图集名称索引的部件。
 */
export default function parts(p: Record<string, number>, pet: TPetDefinition<"companion">): Record<string, IPart> {
  const result: Record<string, IPart> = {};

  const root = joint(undefined, 0, p.ParamJump);

  body(result, p, pet, root);

  for (const id of [
    "FL",
    "FR",
    "HL",
    "HR"
  ]) {
    leg(result, p, pet.anatomy === "dog", root, id);
  }

  head(result, p, pet, root);

  return result;
}
