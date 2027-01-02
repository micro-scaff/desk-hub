/** 狗狗的专属部件组装。 */
import body from "./body";
import head from "./head";
import type IPart from "../../rig/types/IPart";
import joint from "../../rig/joints/joint";
import leg from "./leg";

/**
 * 将狗狗的动作和外观参数绑定到四肢、躯干与头部。
 * @param p 当前姿势。
 * @returns 以图集名称索引的部件。
 */
export default function parts(p: Record<string, number>): Record<string, IPart> {
  const result: Record<string, IPart> = {};

  const root = joint(undefined, 0, p.ParamJump);

  body(result, p, root);

  for (const id of [
    "FL",
    "FR",
    "HL",
    "HR"
  ]) {
    leg(result, p, root, id);
  }

  head(result, p, root);

  return result;
}
