/** 统一转换浮层坐标和手动移动限制。 */
import {
  personality
} from "../memory";
import type IPlayer from "./IPlayer";
import type IActor from "./IActor";

/**
 * 取当前显示位置，兼容行进中暂停的角色。
 * @param player 当前桌面角色。
 * @param reduced 是否要求减少动态效果。
 * @returns 互动起点和关系。
 */
export default function snapshot(player: IPlayer, reduced: boolean): IActor {
  const {
    kind, pet, element
  } = player;

  const rect = element.getBoundingClientRect();

  return {
    kind,
    x: rect.left + rect.width / 2,
    y: rect.top + rect.height / 2,
    size: rect.width,
    movable: !reduced && pet.roamingMode !== "fixed",
    personality: personality(kind, pet),
    friends: pet.memory?.friends ?? {}
  };
}
