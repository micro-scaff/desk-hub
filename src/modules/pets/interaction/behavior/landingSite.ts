/** 为重叠的拖放终点寻找仍能与伙伴互动的相邻位置。 */
import type IActor from "../stage/IActor";
import overlaps from "./overlaps";

/**
 * 保护两只宠物中心的点击区域，优先向松手一侧落地。没有空间时保留用户位置。
 * @param actor 被放下的角色。
 * @param actors 其他可互动的宠物，允许包含自己。
 * @returns 适合落地的快照，无需让位时返回原快照。
 */
export default function landingSite(actor: IActor, actors: IActor[]): IActor {
  if (!actor.movable) {
    return actor;
  }

  const others = actors.filter(other => {
    return other.kind !== actor.kind;
  });

  const r = actor.size / 2;

  let result = actor;

  let shortest = Infinity;

  /**
   * 仅保留完整可见且不遮挡第三只宠物的最近位置。
   * @param site 备选位置。
   * @returns {void} 无返回值。
   */
  function consider(site: IActor): void {
    const distance = Math.hypot(site.x - actor.x, site.y - actor.y);

    if (site.x < r || site.y < r || site.x + r > window.innerWidth || site.y + r > window.innerHeight || distance >= shortest) {
      return;
    }

    if (others.every(item => {
      return !overlaps(site, item);
    })) {
      shortest = distance;
      result = site;
    }
  }

  for (const other of others) {
    if (!overlaps(actor, other)) {
      continue;
    }

    const span = r + other.size / 2;

    for (const direction of [
      1,
      -1
    ]) {
      consider({
        ...actor,
        x: other.x + direction * span
      });
      consider({
        ...actor,
        y: other.y + direction * span
      });
    }
  }

  return result;
}
