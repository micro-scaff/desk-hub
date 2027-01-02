/** 只在真正参与演出时为好友关系计数。 */
import {
  socialize
} from "../social";
import type World from "../stage/World";
import type Scene from "../stage/Scene";

/**
 * 在同一舞台编排相遇、围观、结伴以及物种彩蛋。
 * @param world 当前工作区。
 * @param scene 照顾等外部事件已有的场景，自动相遇时双方就绪后再创建。
 * @param source 自动问候、日常结伴或外部事件来源。
 * @returns 是否发生互动。
 */
export default function performSocial(world: World, scene: Scene | undefined, source?: Parameters<typeof socialize>[2]): boolean {
  const automatic = typeof source === "string";

  const actors = world.actors(automatic ? undefined : source?.kind, automatic);

  if (actors.length < 2 || scene?.reduced || world.preference.matches) {
    return false;
  }

  if (automatic && actors.some(actor => {
    return actor.size === 0 || world.players.get(actor.kind)?.element.firstElementChild?.getAttribute("aria-busy") === "true";
  })) {
    return false;
  }

  const members = socialize(actors, scene ?? world.begin(automatic), source, world.recentStories);

  // 同伴可在未选择桌面互动时相互问候；两只都主动开启后才能保存好友记录。
  if (automatic && members.some(kind => {
    return !world.players.get(kind)?.pet.interaction;
  })) {
    return members.length > 1;
  }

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
