/** 以同一时间基准结算家庭中各只宠物的状态。 */
import type {
  IPetHome
} from "../../types";
import adoptedPets from "./adoptedPets";
import settlePet from "../care/settlePet";

/**
 * 在同一时刻刷新已领养宠物的自然消耗，保留未满一个周期的余数。
 * @param home 已校验的家庭档案。
 * @param now 当前时间戳。
 * @returns 更新后的家庭快照，不修改原档案。
 */
export default function settleHome(home: IPetHome, now: number): IPetHome {
  const next = {
    ...home
  };

  for (const [
    kind,
    pet
  ] of adoptedPets(home)) {
    next[kind] = settlePet(pet, now);
  }

  return next;
}
