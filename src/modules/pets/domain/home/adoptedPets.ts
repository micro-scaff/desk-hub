/** 从家庭档案筛选已领养的物种及其记录。 */
import kinds from "../../species/kinds";
import type {
  IPet,
  IPetHome,
  TPetKind
} from "../../types";

/**
 * 按物种清单顺序取出已领养宠物，排除共享进度和提醒等字段。
 * @param home 已校验的家庭档案。
 * @returns 物种标识及对应档案组成的列表。
 */
export default function adoptedPets(home: IPetHome): [TPetKind, IPet][] {
  const pets: [TPetKind, IPet][] = [];

  for (const kind of kinds) {
    const pet = home[kind];

    if (pet) {
      pets.push([
        kind,
        pet
      ]);
    }
  }

  return pets;
}
