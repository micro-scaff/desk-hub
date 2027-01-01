/**
 * 依照领养时刻和物种生成稳定性格，旧档无需额外写入。
 */
import kinds from "../../species/kinds";
import type {
  IPet,
  TPetKind
} from "../../types";
import type TPersonality from "./TPersonality";

const traits: TPersonality[] = [
  "clingy",
  "proud",
  "playful",
  "shy",
  "lazy",
  "naughty",
  "curious"
];

/**
 * 领养时刻相同的猫狗也能拥有不同性格，改名和导入不影响结果。
 * @param kind 宠物种类。
 * @param pet 当前宠物档案。
 * @returns 这只宠物的性格。
 */
export default function personality(kind: TPetKind, pet: IPet): TPersonality {
  return traits[(pet.createdAt + kinds.indexOf(kind)) % traits.length];
}
