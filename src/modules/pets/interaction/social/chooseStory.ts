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
 * @returns 场景、主角和配角。
 */
export default function chooseStory(first: IActor, second: IActor): TCast {
  const both = first.movable && second.movable;

  const choices: TStory[] = [
    "greet",
    "copy",
    "nap"
  ];

  const specials: TCast[] = [];

  if (both) {
    choices.push("tag", "parade", "flop");
  }

  if (both || Math.abs(first.x - second.x) > .5 * (first.size + second.size)) {
    choices.push("ball");
  }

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

  if (specials.length > 0 && Math.random() < .42) {
    return specials[Math.floor(Math.random() * specials.length)];
  }

  const story = choices[Math.floor(Math.random() * choices.length)];

  return Math.random() < .5 ? [
    story,
    first,
    second
  ] : [
    story,
    second,
    first
  ];
}
