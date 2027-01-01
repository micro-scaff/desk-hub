/**
 * 桌面真实松手后落地，曲线模仿优先于主动找邻近伙伴。
 */
import {
  Sparkles,
  Stars
} from "lucide-react";

import {
  clamp
} from "@/shared/utils/geometry";
import type {
  IPoint
} from "@/shared/utils/geometry";

import {
  socialize
} from "../social";
import type IActor from "../stage/IActor";
import type Scene from "../stage/Scene";
import type World from "../stage/World";
import landingSite from "./landingSite";
import trace from "./trace";

/**
 * 找出落点附近最近的空闲角色，避免另一端的伙伴抢走本次触发。
 * @param actors 当前空闲角色。
 * @param actor 刚被放下的角色。
 * @returns 相距不足一个半身位的邻居，距离过大时为空。
 */
function neighbor(actors: IActor[], actor: IActor): IActor | undefined {
  let nearest: IActor | undefined;

  let limit = 1.5;

  for (const other of actors) {
    const space = Math.hypot(other.x - actor.x, other.y - actor.y) * 2 / (other.size + actor.size);

    if (other.kind !== actor.kind && space < limit) {
      nearest = other;
      limit = space;
    }
  }

  return nearest;
}

/**
 * 在同一场景中等落地动作完成再相遇。中途拖动、收起或照顾时，场景会取消计时器。
 * @param world 当前工作区。
 * @param scene 已经播放落地反馈的场景。
 * @param actor 落地的角色。
 * @param delay 延迟毫秒数，快速落地时要等眩晕星星散去。
 * @returns {void} 无返回值。
 */
function greet(world: World, scene: Scene, actor: IActor, delay: number): void {
  if (world.frequency === "quiet" || world.preference.matches) {
    return;
  }

  const friend = neighbor(world.actors(), actor);

  if (!friend) {
    return;
  }

  scene.keep(delay + 50);
  scene.after(delay, () => {
    if (world.blocked || world.scene !== scene || scene.exclusive || world.frequency === "quiet" || world.preference.matches) {
      return;
    }

    const actors = world.actors();

    const current = actors.find(other => {
      return other.kind === actor.kind;
    });

    if (!current) {
      return;
    }

    const partner = neighbor(actors, current);

    if (partner?.kind === friend.kind && socialize([
      current,
      partner
    ], scene).length === 2) {
      world.remember(current.kind, {
        type: "friend",
        friend: partner.kind
      });
    }
  });
}

/**
 * 保存归一化落点，按末段速度播放轻落、弹跳或翻滚，并识别本次拖动的意图。
 * @param world 工作区活动。
 * @param release 鼠标松开时的角色位置。
 * @param samples 松手前短暂保留的曲线。
 * @param velocity 末段速度，单位像素每毫秒。
 * @returns {void} 无返回值。
 */
export default function land(world: World, release: IActor, samples: IPoint[], velocity: number): void {
  const actor = landingSite(release, world.actors());

  const {
    x, y, size, kind
  } = actor;

  const left = (x - size / 2) / Math.max(1, window.innerWidth - size);

  const top = (y - size / 2) / Math.max(1, window.innerHeight - size);

  if (actor !== release) {
    const controller = world.players.get(kind)?.controller;

    controller?.drag({
      x: left,
      y: top
    });
    controller?.drop();
  }

  world.remember(kind, {
    type: "nest",
    x: clamp(left, 0, 1),
    y: clamp(top, 0, 1)
  });
  const scene = world.begin();

  const fast = velocity > 1.15;

  scene.act(actor, 0, 580, {
    from: release,
    pose: fast ? "rest" : "idle",
    effect: fast ? "roll" : (velocity > .55 ? "bounce" : "squash")
  });

  if (fast) {
    scene.prop(Stars, 360, 830, {
      x,
      y: y - size * .3
    }, {
      x,
      y: Math.max(14, y - size * .57)
    }, "#d59d28", 26);
  }

  const curve = trace(samples, size);

  if (curve.length === 0) {
    greet(world, scene, actor, fast ? 1210 : 980);

    return;
  }

  if (!actor.movable) {
    return;
  }

  scene.act(actor, 590, 650, {
    tilt: 12,
    effect: "peek"
  });
  scene.prop(Sparkles, 630, 580, actor, {
    x,
    y: y - size * .4
  }, "#db9624", 20);
  const friend = world.actors().find(other => {
    return other.kind !== kind && other.movable && Math.hypot(other.x - x, other.y - y) < size * 3;
  });

  const members = friend ? [
    actor,
    friend
  ] : [
    actor
  ];

  for (const guest of members) {
    const delay = guest === actor ? 1250 : 1780;

    for (const [
      i,
      point
    ] of curve.entries()) {
      const slide = guest.kind === "penguin" && i >= 10 ? 1.25 : 1;

      scene.act(guest, delay + i * 215, 215, {
        pose: "run",
        dx: point.x * slide,
        dy: point.y * slide
      });
    }
  }
}
