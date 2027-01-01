/** 识别手势后的主动回应，不调用养成接口。 */
import {
  Heart,
  Sparkles,
  CloudLightning
} from "lucide-react";

import type {
  IPoint
} from "@/shared/utils/geometry";

import type IActor from "../stage/IActor";
import type World from "../stage/World";
import nearby from "./nearby";
import socialize from "./socialize";

/**
 * 回应抚摸、挠痒、挥手、连击和静候等动作。
 * @param world 当前桌面。
 * @param actor 主角。
 * @param point 捕捉到手势时的光标。
 * @param action 识别结果。
 * @returns {void} 无返回值。
 */
export default function answer(world: World, actor: IActor, point: IPoint, action: "rub" | "tickle" | "circle" | "tease" | "nuzzle" | "angry" | "shy"): void {
  const scene = world.begin();

  const {
    size, x, y, kind
  } = actor;

  const target = nearby(actor, point);

  const opposite = target.facing === "left" ? "right" : "left";

  const top = {
    x,
    y: Math.max(16, y - size * .36)
  };

  const up = {
    x,
    y: Math.max(16, y - size * .75)
  };

  if (action === "rub" || action === "tickle") {
    const tickle = action === "tickle";

    scene.act(actor, 0, 1450, {
      pose: "pet",
      effect: tickle ? "shake" : "sway",
      gesture: tickle ? "tickle" : undefined
    });

    if (tickle && actor.movable) {
      scene.act(actor, 1450, 1250, {
        pose: "rest",
        effect: "flip"
      });
    }

    scene.prop(Heart, 0, 1250, top, up, "#e84c78", 21);
    world.remember(kind, {
      type: "touch"
    });

    if (!tickle && world.frequency !== "quiet") {
      socialize(world, scene, {
        kind,
        action: "pet"
      });
    }

    return;
  }

  if (action === "angry" || action === "shy") {
    const offset = action === "shy" && actor.movable ? size * .45 * (opposite === "left" ? -1 : 1) : 0;

    scene.act(actor, 0, 650, {
      facing: opposite,
      dx: offset,
      effect: "shake"
    });
    scene.act(actor, 650, 1000, {
      facing: opposite,
      dx: offset,
      pose: "rest"
    });
    scene.act(actor, 1650, 1000, {
      facing: target.facing,
      gesture: "wink",
      effect: "peek"
    });

    if (action === "angry") {
      scene.prop(CloudLightning, 0, 1450, top, up, "#8567bd", 24);
    }

    return;
  }

  if (action === "tease") {
    scene.act(actor, 0, 420, {
      pose: "stretch",
      facing: target.facing,
      effect: "squash"
    });
    scene.act(actor, 420, 540, {
      ...target,
      pose: "run",
      effect: "bounce"
    });
    scene.act(actor, 960, 940, {
      ...target,
      gesture: "reach"
    });
    scene.prop(Sparkles, 780, 850, point, point, "#efaa38", 24);

    return;
  }

  const reverse = action === "nuzzle";

  scene.act(actor, 0, 760, {
    ...target,
    pose: actor.movable ? "run" : "idle"
  });
  scene.act(actor, 760, 1000, {
    ...target,
    gesture: "reach",
    effect: "nod"
  });
  scene.act(actor, 1760, 1100, {
    ...target,
    pose: "pet",
    effect: "sway"
  });
  scene.prop(reverse ? Heart : Sparkles, 1320, 1100, point, {
    x: point.x,
    y: point.y - 28
  }, reverse ? "#e34f80" : "#efa528", 20);
}
