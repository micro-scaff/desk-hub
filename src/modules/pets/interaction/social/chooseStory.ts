/**
 * 选择适合这对宠物性格、所在空间与移动权限的演出，安排各自的角色。
 */
import type {
  TPetKind
} from "../../types";
import type {
  IActor
} from "../index";
import type TStory from "./TStory";
import drawStory from "./drawStory";

const small = new Set<TPetKind>([
  "hamster",
  "chick",
  "sugar-glider",
  "hedgehog",
  "guinea-pig",
  "squirrel",
  "chinchilla",
  "rabbit",
  "parrot"
]);

const favorites: Record<IActor["personality"], TStory> = {
  clingy: "greet",
  proud: "flop",
  playful: "ball",
  shy: "copy",
  lazy: "nap",
  naughty: "tag",
  curious: "parade"
};

type TCast = [TStory, IActor, IActor];

/**
 * 普通互动按性格增加入选次数。组合彩蛋有独立的抽选机会，先后顺序不影响触发。
 * @param first 第一只宠物。
 * @param second 第二只宠物。
 * @param recent 同一桌面最近的剧情，按时间从早到晚排列。
 * @param opening 是否从初次见面的互动中抽选。
 * @returns 场景、主角和配角。
 */
export default function chooseStory(first: IActor, second: IActor, recent: readonly TStory[] = [], opening = false): TCast {
  const both = first.movable && second.movable;

  const mobile = first.movable || second.movable;

  const games: TStory[] = [
    "duet"
  ];

  if (mobile) {
    games.push("butterfly", "gift");
  }

  if (both) {
    games.push("leapfrog", "peekaboo");
  }

  // 固定后可选的开场较少。玩过一轮后也允许抽到普通剧情，避免反复对舞。
  if (opening) {
    const openings: TStory[] = [
      "greet",
      ...games
    ];

    if (openings.some(name => {
      return !recent.includes(name);
    })) {
      return drawStory(first, second, openings, [], recent);
    }
  }

  if (!mobile && Math.hypot(first.x - second.x, first.y - second.y) > 1.35 * (first.size + second.size)) {
    return drawStory(first, second, [
      "copy",
      "duet",
      "greet"
    ], [], recent);
  }

  const choices: TStory[] = [
    "greet",
    "copy",
    "nap"
  ];

  const specials: TCast[] = [];

  if (both) {
    choices.push("tag", "parade", "flop");
  }

  if (mobile && (both || Math.abs(first.x - second.x) > .5 * (first.size + second.size))) {
    choices.push("ball");
  }

  choices.push(...games);

  for (const a of [
    first,
    second
  ]) {
    const b = a === first ? second : first;

    const favorite = favorites[a.personality];

    if (choices.includes(favorite)) {
      choices.push(favorite, favorite);
    }

    if (a.kind === "parrot") {
      specials.push([
        "echo",
        b,
        a
      ]);
    }

    if (a.kind === "hamster" && small.has(b.kind)) {
      specials.push([
        "seed",
        a,
        b
      ]);
    }

    if (a.kind === "squirrel" && b.kind === "hedgehog") {
      specials.push([
        "chestnut",
        a,
        b
      ]);
    }

    if (!both) {
      continue;
    }

    if (a.kind === "dog" && b.kind === "cat") {
      specials.push([
        "fetch",
        a,
        b
      ]);
    }

    if (a.kind === "duck" && b.kind === "chick") {
      specials.push([
        "waddle",
        a,
        b
      ]);
    }

    if (a.kind === "penguin" && b.kind === "turtle") {
      specials.push([
        "slide",
        a,
        b
      ]);
    }

    if (small.has(b.kind)) {
      if (a.kind === "capybara") {
        specials.push([
          "orbit",
          a,
          b
        ]);
      }

      if ((a.kind === "capybara" || a.kind === "turtle") && a.size >= .85 * b.size && a.y > b.size + .1 * a.size) {
        specials.push([
          "ride",
          a,
          b
        ]);
      }
    }
  }

  return drawStory(first, second, choices, specials, recent);
}
