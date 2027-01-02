/** 在所有宠物之间协调同伴问候、日常演出与主动邀请。 */
import type World from "../stage/World";
import daily from "./daily";
import offer from "../ui/offer";
import playChase from "./playChase";
import socialize from "./socialize";

/**
 * 新伙伴先互相问候，之后按共享冷却安排演出。游戏和送礼维持独立的邀请间隔。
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

  const players = [
    ...world.players.values()
  ];

  if (world.scene || world.blocked || world.preference.matches || players.some(player => {
    return player.menu;
  })) {
    return;
  }

  const pair = !quiet && players.length === 2 && players.every(player => {
    return player.pet.interaction !== false;
  });

  const greeting = pair && world.greetingAt > 0;

  if (now < (greeting ? world.greetingAt : world.nextStory)) {
    return;
  }

  const enabled = players.some(player => {
    return player.pet.interaction;
  });

  if (pair && (greeting || !enabled || (now < world.nextInvite && Math.random() < .72))) {
    if (socialize(world, undefined, greeting ? "welcome" : "visit")) {
      world.greetingAt = 0;
    }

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
