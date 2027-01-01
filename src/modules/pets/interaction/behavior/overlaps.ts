/** 让漫游和手动落地共用同一套宠物点击区域判定。 */
import type IActor from "../stage/IActor";

type TBody = Pick<IActor, "x" | "y" | "size">;

/**
 * 角色大小可能不同，同时检查彼此的中心是否被遮挡。
 * @param site 候选落点的中心及身位大小。
 * @param other 现有角色的中心及身位大小。
 * @returns 两个本体的中心是否过近。
 */
export default function overlaps(site: TBody, other: TBody): boolean {
  const distance = Math.max(Math.abs(site.x - other.x), Math.abs(site.y - other.y));

  return distance < Math.max(site.size, other.size) * .62;
}
