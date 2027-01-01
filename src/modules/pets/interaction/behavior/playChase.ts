/** 近身追逐的三种玩法。仅根据光标走向变化推进，不接管空白处点击。 */
import {
  Eye,
  MousePointer2,
  Sparkles
} from "lucide-react";

import type {
  IPoint
} from "@/shared/utils/geometry";

import type IActor from "../stage/IActor";
import type Scene from "../stage/Scene";
import dodge from "./dodge";
import statue from "./statue";

/**
 * 根据玩家接近、离开和再次靠近的节奏切换动作。
 * @param scene 互动时钟。
 * @param actor 发起者。
 * @param mode 木头人、捉迷藏或鼠标影子。
 * @param point 开始时的鼠标位置。
 * @returns {void} 无返回值。
 */
export default function playChase(scene: Scene, actor: IActor, mode: "statue" | "hide" | "shadow", point: IPoint): void {
  const {
    x, y, size, movable
  } = actor;

  const limit = mode === "shadow" ? 3 : 2;

  scene.keep(11_500);
  scene.after(11_500, () => {
    scene.track = undefined;
  });
  scene.exclusive = true;
  scene.act(actor, 0, 440, {
    pose: "stretch",
    effect: "peek"
  });
  const start = {
    x,
    y: y - size * .22
  };

  if (mode === "shadow") {
    scene.prop(MousePointer2, 0, 450, point, start, "#9266ce", 22);
  } else {
    scene.prop(Eye, 0, 500, start, {
      x,
      y: Math.max(11, y - size * .45)
    }, "#589085", 20);
  }

  /**
   * 让宠物庆祝后回到原位。结束时撤下指针监听，不再重复触发。
   * @param offsetX 当前相对横向位移。
   * @param offsetY 当前相对纵向位移。
   * @returns {void} 无返回值。
   */
  function finish(offsetX: number, offsetY: number): void {
    scene.track = undefined;
    const here = {
      x: x + offsetX,
      y: y + offsetY
    };

    scene.prop(Sparkles, 0, 1000, here, {
      x: here.x,
      y: Math.max(14, here.y - size * .5)
    }, "#efab34", 26);
    scene.act(actor, 0, 1350, {
      dx: offsetX,
      dy: offsetY,
      effect: mode === "statue" ? "flip" : "bounce",
      pose: "pet"
    });
    scene.act(actor, 1350, 720, {
      pose: movable ? "run" : "idle"
    });
    scene.after(2100, () => {
      scene.stop();
    });
  }

  scene.after(460, () => {
    if (mode === "statue") {
      scene.track = statue(scene, actor, point, finish);

      return;
    }

    const cooldown = mode === "hide" ? 1050 : 670;

    let here = dodge(scene, actor, mode, point, actor);

    let outside = Math.hypot(point.x - here.x, point.y - here.y) > size * .88;

    let round = 0;

    let next = performance.now() + cooldown;

    let shadowUntil = 0;

    scene.track = cursor => {
      const now = performance.now();

      const distance = Math.hypot(cursor.x - here.x, cursor.y - here.y);

      if (distance > size * .88) {
        outside = true;
      }

      if (now < next) {
        return;
      }

      if (outside && distance < size * .74) {
        round++;

        if (round >= limit) {
          finish(here.x - x, here.y - y);

          return;
        }

        here = dodge(scene, actor, mode, cursor, here);
        outside = Math.hypot(cursor.x - here.x, cursor.y - here.y) > size * .88;
        next = now + cooldown;
      } else if (mode === "shadow" && now >= shadowUntil) {
        const mouth = {
          x: here.x,
          y: here.y - size * .22
        };

        scene.prop(MousePointer2, 0, 330, mouth, mouth, "#9266ce", 22);
        shadowUntil = now + 300;
      }
    };
  });
}
