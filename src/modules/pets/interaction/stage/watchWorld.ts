/** 统一处理全局中断、主动互动节奏及空闲唤醒。 */
import bridge from "../../ipc/bridge";
import watchPointer from "../behavior/watchPointer";
import schedule from "../behavior/schedule";
import daily from "../behavior/daily";
import type World from "./World";

/**
 * 订阅现有桌面消息，隐藏、被动截图、切换显示器与减少动态时立即释放演出。
 * @param world 当前浮层。
 * @returns 整个工作区的清理入口。
 */
export default function watchWorld(world: World): () => void {
  const {
    pets
  } = bridge;

  let idle = false;

  const seen = new Set<string>();

  const clear = (): void => {
    world.scene?.stop();
    world.point = undefined;
    world.external = false;

    for (const player of world.players.values()) {
      player.gaze.weight = 0;

      if (player.element.dataset.petGrab) {
        player.element.dispatchEvent(new Event("blur"));
      }
    }
  };

  const passive = pets.onPassive(value => {
    world.passive = value;

    if (value) {
      clear();
    }
  });

  const offPointer = watchPointer(world);

  const offIdle = pets.interaction.onIdle(value => {
    if (idle === value) {
      return;
    }

    idle = value;
    clear();
    const [
      actor
    ] = world.actors();

    if (actor && !world.blocked && !world.preference.matches) {
      daily(world, world.begin(), actor, idle ? "nap" : "greet");
    }
  });

  const moving = (event: MouseEvent): void => {
    world.external = event.buttons !== 0 && !document.querySelector("[data-pet-grab]");
  };

  const timer = window.setInterval(() => {
    if (idle || world.blocked) {
      return;
    }

    let welcome = false;

    for (const player of world.players.values()) {
      if (!player.pet.interaction || seen.has(player.kind)) {
        continue;
      }

      seen.add(player.kind);
      const previous = player.pet.memory?.last;

      if (previous && Date.now() - previous > 12 * 3_600_000) {
        welcome = true;
      }

      world.remember(player.kind, {
        type: "visit"
      });
    }

    const actor = welcome && world.actors()[0];

    if (actor && !world.scene && !world.preference.matches) {
      daily(world, world.begin(), actor, "greet");
    }

    schedule(world);
  }, 2200);

  window.addEventListener("mousemove", moving);
  window.addEventListener("pointerup", moving);
  window.addEventListener("pointercancel", moving);
  window.addEventListener("resize", clear);
  document.addEventListener("visibilitychange", clear);
  world.preference.addEventListener("change", clear);

  return () => {
    window.clearInterval(timer);
    window.removeEventListener("mousemove", moving);
    window.removeEventListener("pointerup", moving);
    window.removeEventListener("pointercancel", moving);
    window.removeEventListener("resize", clear);
    document.removeEventListener("visibilitychange", clear);
    world.preference.removeEventListener("change", clear);
    passive();
    offIdle();
    offPointer();
    clear();
  };
}
