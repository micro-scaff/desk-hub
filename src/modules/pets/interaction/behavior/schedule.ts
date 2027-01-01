/** 在所有宠物之间共享一次主动邀请，按性格与时段选择活动。 */
import type World from "../stage/World";
import daily from "./daily";
import offer from "../ui/offer";
import playChase from "./playChase";
import socialize from "./socialize";

/**
 * 计划本轮邀请，下轮按间隔重新抽选，不补发离线事件。
 * @param world 当前工作区。
 * @returns {void} 无返回值。
 */
export default function schedule(world: World): void {
  const now = Date.now();

  const active = world.frequency === "active";

  const quiet = world.frequency === "quiet";

  const interval = (): number => {
    return (active ? 3 + Math.random() * 3 : 10 + Math.random() * 10) * 60_000;
  };

  if (!world.nextInvite) {
    world.nextInvite = now + interval();
    world.nextStory = now + (active ? 14_000 : 50_000);
  }

  if (now < world.nextStory || world.scene || world.blocked || world.preference.matches
     || [
       ...world.players.values()
     ].some(player => {
       return player.menu;
     })) {
    return;
  }

  const actors = world.actors();

  if (actors.length === 0) {
    return;
  }

  const actor = actors[Math.floor(Math.random() * actors.length)];

  const {
    personality
  } = actor;

  if (!quiet && now >= world.nextInvite) {
    world.nextInvite = now + interval();
    const odds = personality === "playful" ? .22 : .48;

    offer(world, actor, Math.random() < odds);

    return;
  }

  const scene = world.begin();

  if (quiet) {
    daily(world, scene, actor, "time");

    return;
  }

  if (actors.length > 1 && Math.random() < .72 && socialize(world, scene)) {
    return;
  }

  const {
    point
  } = world;

  const choice = Math.random();

  const distant = point && Math.hypot(actor.x - point.x, actor.y - point.y) / actor.size;

  if (point && distant && distant > 1.2 && distant < 3.8 && actor.movable && choice < .48) {
    const shadow = personality === "naughty" || Math.random() < .25;

    playChase(scene, actor, shadow ? "shadow" : "statue", point);

    return;
  }

  if (actor.movable && choice < .14) {
    if (personality === "curious" || personality === "shy") {
      playChase(scene, actor, "hide", point ?? actor);
    } else {
      daily(world, scene, actor, "edge");
    }
  } else {
    const curious = personality === "curious" || personality === "playful";

    daily(world, scene, actor, choice < (curious ? .78 : .45) ? "surprise" : "time");
  }
}
