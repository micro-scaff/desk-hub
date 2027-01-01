/** 连接小游戏与桌面角色，复用场景的互斥和中断控制。 */
import type IActor from "../stage/IActor";
import type World from "../stage/World";
import type {
  TGame
} from "../memory";
import GameHub from "../games/GameHub";

/**
 * 暂停主角和一位最近的搭档，关闭时不影响已有成长值。
 * @param world 当前工作区。
 * @param actor 主角。
 * @param initial 接受主动邀请后直接开始的游戏。
 * @returns {void} 无返回值。
 */
export default function openGames(world: World, actor: IActor, initial?: TGame): void {
  const player = world.players.get(actor.kind);

  if (!player || !world.free(player) || world.blocked) {
    return;
  }

  const scene = world.begin();

  scene.exclusive = true;
  const friends = world.actors().filter(other => {
    return other.kind !== actor.kind;
  });

  /**
   * 距离接近时优先选择经常一起玩的角色。
   * @param other 可参与游戏的同伴。
   * @returns 选择分数，越小越合适。
   */
  const score = (other: IActor): number => {
    return Math.hypot(other.x - actor.x, other.y - actor.y) - Math.min(10, actor.friends[other.kind] ?? 0) * 8;
  };

  const [
    friend
  ] = friends.toSorted((a, b) => {
    return score(a) - score(b);
  });

  const turns = new Map<string, number>();

  scene.act(actor, 0, 90_000, {});

  if (friend) {
    scene.act(friend, 0, 90_000, {});
  }

  scene.display(<GameHub
    key="games"
    kind={actor.kind}
    friend={friend?.kind}
    anchor={player.element}
    initial={initial}
    reduced={scene.reduced || !actor.movable}
    react={(pose, duration, dx, dy, partner) => {
      const target = partner && friend ? friend : actor;

      const turn = (turns.get(target.kind) ?? 0) + 1;

      turns.set(target.kind, turn);
      const moving = target.movable && Boolean(dx || dy);

      scene.act(target, 0, moving ? duration / 2 : duration, {
        pose,
        dx,
        dy,
        gesture: pose === "idle" ? "reach" : undefined
      });
      scene.after(moving ? duration / 2 : duration, () => {
        if (turns.get(target.kind) !== turn) {
          return;
        }

        scene.act(target, 0, duration / 2, {
          pose: moving ? "run" : "idle"
        });

        if (moving) {
          scene.after(duration / 2, () => {
            if (turns.get(target.kind) === turn) {
              scene.act(target, 0, 200, {});
            }
          });
        }
      });
    }}
    finish={played => {
      if (played && world.scene === scene) {
        world.remember(actor.kind, {
          type: "game",
          game: played
        });

        if (friend && played === "pinecone") {
          world.remember(actor.kind, {
            type: "friend",
            friend: friend.kind
          });
        }
      }

      scene.stop();
    }} />);
}
