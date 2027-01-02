/** 根据已领养宠物的漫游开关决定是否需要桌面窗口。 */
import kinds from "../../species/kinds";
import type {
  IPetHome
} from "../../types";

/**
 * 判断是否需要显示共用的桌面浮层。
 * @param home 当前已领养的宠物档案。
 * @returns 至少有一只宠物开启了漫游时为真。
 */
export default function hasRoaming(home: IPetHome): boolean {
  return kinds.some(kind => {
    return home[kind]?.roaming;
  });
}
