/** 复用原有指针采样。只有离光标最近的宠物参与一次手势。 */
import type World from "../stage/World";
import type IPlayer from "../stage/IPlayer";
import onCursorHit from "../../desktop/input/onCursorHit";
import snapshot from "../stage/snapshot";
import answer from "./answer";
import recognize from "./recognize";

/**
 * 观察局部轨迹，离开、切换宠物或触发后清除短期样本。
 * @param world 当前桌面。
 * @returns 取消订阅的方法。
 */
export default function watchPointer(world: World): () => void {
  let last: IPlayer | undefined;

  let samples: Parameters<typeof recognize>[0] = [];

  let cooldown = 0;

  let stillSince = 0;

  let lastMotion = 0;

  return onCursorHit((x, y) => {
    const now = Date.now();

    const previous = world.point;

    const point = {
      x,
      y
    };

    world.point = point;
    const speed = previous ? Math.hypot(previous.x - x, previous.y - y) : 0;

    if (speed > 2) {
      stillSince = now;
    }

    if (world.blocked || world.scene) {
      samples = [];
      stillSince = now;

      if (!world.blocked) {
        world.scene?.track?.(point);
      }

      return;
    }

    let nearest: IPlayer | undefined;

    let distance = Infinity;

    for (const player of world.players.values()) {
      player.gaze.weight = 0;

      if (!world.free(player) || player.menu) {
        continue;
      }

      const rect = player.element.getBoundingClientRect();

      const dx = (x - rect.left) / rect.width - .5;

      const dy = (y - rect.top) / rect.height - .5;

      const radius = Math.hypot(dx, dy);

      if (radius < 2.8 && radius < distance) {
        distance = radius;
        nearest = player;
      }
    }

    if (!nearest || nearest !== last || now - lastMotion > 450) {
      samples = [];
      stillSince = now;
      last = nearest;
    }

    lastMotion = now;

    if (!nearest || cooldown > now) {
      return;
    }

    const actor = snapshot(nearest, world.preference.matches);

    const dx = (x - actor.x) / actor.size;

    const dy = (y - actor.y) / actor.size;

    const {
      gaze
    } = nearest;

    gaze.weight = Math.min(1, 2.8 - distance);
    gaze.x = dx / Math.max(.6, distance);
    gaze.y = dy / Math.max(.6, distance);
    samples = samples.filter(sample => {
      return now - sample.at < 1700;
    });

    if (speed > 2) {
      samples.push({
        x: dx,
        y: dy,
        at: now
      });
    }

    const action = recognize(samples);

    const petting = action === "rub" || action === "tickle";

    const near = distance > .67 && distance < 1.52;

    const attentive = (nearest.pet.memory?.touches ?? 0) > 7 || actor.personality === "clingy";

    const nuzzle = near && now - stillSince > (attentive ? 1000 : 2100) && actor.personality !== "proud";

    const shy = actor.personality === "shy" && near && speed > actor.size * 1.25;

    const auto = world.frequency !== "quiet" && !world.preference.matches && now > world.nextStory;

    if (action || (auto && (shy || nuzzle))) {
      cooldown = now + (petting ? 1600 : 4200);
      answer(world, actor, point, action ?? (shy ? "shy" : "nuzzle"));
      samples = [];
    }
  });
}
