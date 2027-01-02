/** 协调照顾与在场伙伴，避免正在照顾的宠物被动发起其他互动。 */
import type IPlayer from "../../interaction/stage/IPlayer";
import type World from "../../interaction/stage/World";
import socialize from "../../interaction/behavior/socialize";
import watchReaction from "../../services/watchReaction";

/**
 * 优先展示仍有效的照顾动作，已经开始的互动统一取消。
 * @param player 桌面角色。
 * @param world 当前浮层。
 * @returns 取消订阅的方法。
 */
export default function watchCare(player: IPlayer, world: World): () => void {
  const {
    kind, controller, show
  } = player;

  return watchReaction(kind, (reaction, remaining) => {
    const {
      pose
    } = reaction;

    player.busyUntil = reaction.until;
    world.scene?.stop();
    show(undefined);
    controller.react(pose, remaining);

    if (pose !== "play" && player.pet.interaction && world.frequency !== "quiet" && !world.blocked && remaining > 1200) {
      socialize(world, world.begin(), {
        kind,
        action: pose
      });
    }
  });
}
