/** 只在真正参与演出时为好友关系计数。 */
import {
  socialize
} from "../social";
import type World from "../stage/World";
import type Scene from "../stage/Scene";

/**
 * 在同一舞台编排相遇、围观、结伴以及物种彩蛋。
 * @param world 当前工作区。
 * @param scene 已取得控制权的场景。
 * @param source 可选的照顾或抚摸来源。
 * @returns 是否发生互动。
 */
export default function performSocial(world: World, scene: Scene, source?:Parameters<typeof socialize>[2]): boolean {
  const actors = world.actors(source?.kind);

  if (actors.length < 2 || scene.reduced) {
    return false;
  }

  const members = socialize(actors, scene, source);

  const [
    first,
    ...friends
  ] = members;

  for (const friend of friends) {
    if (friend !== first) {
      world.remember(first, {
        type: "friend",
        friend
      });
    }
  }

  return members.length > 1;
}
