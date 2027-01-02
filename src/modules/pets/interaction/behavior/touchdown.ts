/** 桌宠松手后只播放一套落地动作，后续互动以本次落地结束时间为准。 */
import {
  Stars
} from "lucide-react";

import rollPeriod from "../../model/rig/roll/rollPeriod";
import type IActor from "../stage/IActor";
import type IStage from "../stage/IStage";
import type World from "../stage/World";

/**
 * 快速松手时按当前试放年龄播放完整翻滚。模型动作和旧有外层旋转互斥。
 * @param world 当前桌面，用于读取显示阶段和动态偏好。
 * @param scene 管理动作、道具和取消计时的场景。
 * @param actor 避让其他宠物后的落点。
 * @param release 实际松手坐标。
 * @param velocity 松手速度，单位像素每毫秒。
 * @returns 落地动作的持续毫秒数。
 */
export default function touchdown(world: World, scene: IStage, actor: IActor, release: IActor, velocity: number): number {
  const {
    kind, x, y, size
  } = actor;

  const fast = velocity > 1.15;

  const reduced = world.preference.matches;

  const period = fast && !reduced ? rollPeriod(kind, world.players.get(kind)?.stage ?? 0) : 0;

  const duration = period ? Math.round(period * 1000) : 580;

  if (period) {
    scene.act(actor, 0, duration, {
      from: release,
      action: "roll"
    });

    // 星星和好友问候仍在场时也必须结束翻滚，避免下一周从头播放。
    scene.act(actor, duration, 10, {
      pose: "idle"
    });
  } else {
    const effect = fast ? "roll" : (velocity > .55 ? "bounce" : "squash");

    scene.act(actor, 0, duration, {
      from: release,
      pose: fast ? "rest" : "idle",
      effect: reduced ? undefined : effect
    });
  }

  if (fast) {
    scene.prop(Stars, duration - 220, 830, {
      x,
      y: y - size * .3
    }, {
      x,
      y: Math.max(14, y - size * .57)
    }, "#d59d28", 26);
  }

  return duration;
}
