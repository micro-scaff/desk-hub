/** 结伴结束后让离开原位的角色各自走回去。 */
import type Performer from "./Performer";
import travelTime from "./travelTime";

/**
 * 长距离走位安排独立回程，避免演出结束时瞬移。
 * @param performer 已经排完本次动作的角色。
 * @returns {void} 无返回值。
 */
export default function returnHome(performer: Performer): void {
  const {
    actor, x, y
  } = performer;

  const steps = Math.hypot(actor.x - x, actor.y - y) / actor.size;

  if (steps > .2) {
    performer.act(travelTime(steps, true), "run", undefined, {
      x: actor.x,
      y: actor.y
    });
    performer.act(270, "idle");
  }
}
