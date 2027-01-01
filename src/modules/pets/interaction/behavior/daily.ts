/** 分时段安排日常行为与穿过附近的偶发小道具。 */
import {
  createElement
} from "react";

import {
  Leaf,
  Volleyball,
  Sun,
  Moon,
  Stars,
  Sparkles
} from "lucide-react";

import type IActor from "../stage/IActor";
import type World from "../stage/World";
import type Scene from "../stage/Scene";
import NightNest from "./NightNest";
import Butterfly from "./Butterfly";
import socialize from "./socialize";

/**
 * 按时段或性格选择安静的小动作，只有非安静模式会联动附近的伙伴。
 * @param world 当前工作区。
 * @param scene 场景计时器。
 * @param actor 参与角色。
 * @param event 当前场景意图。
 * @returns {void} 无返回值。
 */
export default function daily(world: World, scene: Scene, actor: IActor, event: "greet" | "nap" | "time" | "surprise" | "edge"): void {
  const {
    kind, x, y, size
  } = actor;

  const head = {
    x,
    y: Math.max(18, y - size * .45)
  };

  if (event === "greet") {
    scene.act(actor, 0, 580, {
      gesture: "wink",
      effect: "peek"
    });
    scene.act(actor, 580, 1550, {
      pose: "pet",
      effect: "bounce"
    });
    scene.prop(Sparkles, 350, 1300, actor, head, "#ed993a", 24);

    return;
  }

  if (event === "edge") {
    const side = x < window.innerWidth / 2 ? -1 : 1;

    const dx = side * Math.min(1.9 * size, x - size / 2, window.innerWidth - x - size / 2);

    scene.act(actor, 0, 1000, {
      pose: "run",
      dx
    });
    scene.act(actor, 1000, 1400, {
      dx,
      gesture: "reach",
      effect: "peek",
      tilt: side * 13
    });
    scene.act(actor, 2400, 1100, {
      dx,
      pose: "run",
      dy: y > window.innerHeight / 2 ? -size : size
    });
    scene.act(actor, 3500, 1300, {
      pose: "run"
    });

    return;
  }

  if (event === "surprise") {
    const icon = [
      Leaf,
      Butterfly,
      Volleyball
    ][Math.floor(Math.random() * 3)];

    const side = x < window.innerWidth / 2 ? 1 : -1;

    const end = {
      x: x + size * side * 1.6,
      y
    };

    scene.prop(icon, 0, 2600, {
      x: x - size * side * .65,
      y: y - size * .95
    }, end, icon === Leaf ? "#469d75" : "#dd8b35", 22);

    for (const other of world.actors()) {
      if (Math.hypot(other.x - x, other.y - y) > size * 2.6) {
        continue;
      }

      const watch = other.kind === "capybara" || other.personality === "lazy";

      const dx = watch ? 0 : (end.x - other.x) * .72;

      scene.act(other, 0, 850, {
        effect: "peek",
        facing: end.x > other.x ? "right" : "left"
      });
      scene.act(other, 850, 1800, {
        dx,
        pose: watch ? "rest" : "run",
        effect: watch ? undefined : "bounce"
      });
      scene.act(other, 2650, 1000, {
        dx,
        gesture: watch ? undefined : "reach",
        pose: watch ? "rest" : "idle"
      });
    }

    return;
  }

  const hour = new Date().getHours();

  const night = hour >= 20 || hour < 6;

  if (event === "nap" || night || (hour >= 11 && hour < 14) || actor.personality === "lazy") {
    scene.act(actor, 0, 1600, {
      gesture: "yawn",
      effect: "nod"
    });
    scene.act(actor, 1600, event === "nap" ? 24_000 : 5200, {
      pose: "rest"
    });
    scene.prop(night ? Moon : Sun, 500, 3200, actor, head, night ? "#8075bd" : "#df9928", 21);

    if (night) {
      scene.after(1600, () => {
        scene.display(createElement(NightNest, {
          key: "nest",
          actor
        }));
      });
      scene.prop(Stars, 1500, 4200, head, {
        x: x + size * .4,
        y: head.y - 8
      }, "#dcac52", 20);
    }
  } else if (hour < 11 || world.frequency === "quiet") {
    scene.act(actor, 0, 2400, {
      pose: "stretch",
      gesture: "yawn"
    });
    scene.act(actor, 2400, 1050, {
      pose: "pet",
      gesture: "reach"
    });

    if (world.frequency !== "quiet") {
      socialize(world, scene, {
        kind,
        action: "stretch"
      });
    }
  } else {
    scene.act(actor, 0, 2950, {
      pose: "play"
    });
  }
}
