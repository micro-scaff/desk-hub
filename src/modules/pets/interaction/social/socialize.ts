/**
 * 用同一舞台排演一组桌面小故事，来源宠物的照顾、手势和成长状态保持不变。
 */
import {
  clamp
} from "@/shared/utils/geometry";

import type {
  TPetKind
} from "../../types";
import type {
  IActor,
  IStage
} from "../index";
import type TStory from "./TStory";
import Performer from "./Performer";
import ball from "./ball";
import choosePair from "./choosePair";
import chooseStory from "./chooseStory";
import chorus from "./chorus";
import encounter from "./encounter";
import forage from "./forage";
import parade from "./parade";
import travel from "./travel";

const reactions = {
  pet: "jealous",
  feed: "share",
  rest: "nap",
  stretch: "copy"
} as const satisfies Record<string, TStory>;

interface ISource {
  kind: TPetKind;
  action: keyof typeof reactions;
}

/**
 * 按距离邀请另外一到两只伙伴。排队时固定角色留在原位。
 * @param actors 本次可用的角色。
 * @param cast 已选的主角和搭档。
 * @param walking 是否需要移动。
 * @returns {void} 无返回值。
 */
function invite(actors: IActor[], cast: Performer[], walking: boolean): void {
  const [
    a,
    b
  ] = cast;

  const neighbors = actors.filter(item => {
    return item.kind !== a.actor.kind && item.kind !== b.actor.kind && (!walking || item.movable);
  }).map(actor => {
    const distance = Math.hypot(actor.x - a.x, actor.y - a.y) * 2 / (a.size + actor.size);

    return {
      actor,
      distance
    };
  }).filter(item => {
    return item.distance < 2.7;
  }).toSorted((left, right) => {
    return left.distance - right.distance;
  });

  for (const {
    actor
  } of neighbors.slice(0, 2)) {
    cast.push(new Performer(a.stage, actor));
  }
}

/**
 * 长距离走位安排独立回程，避免演出结束时瞬移。
 * @param performer 已经排完本次动作的角色。
 * @returns {void} 无返回值。
 */
function returnHome(performer: Performer): void {
  const {
    actor, x, y
  } = performer;

  const steps = Math.hypot(actor.x - x, actor.y - y) / actor.size;

  if (steps > .2) {
    performer.act(Math.round(clamp(steps * 710, 450, 2250)), "run", undefined, {
      x: actor.x,
      y: actor.y
    });
    performer.act(270, "idle");
  }
}

/**
 * 选择邻近同伴并同步安排动作，只把实际参与演出的宠物交给调用方记录。
 * @param actors 已过滤冲突状态的角色，包含可选的事件来源。
 * @param stage 当前桌面的场景时钟。
 * @param source 可选的外部事件；发起者仅提供位置，不接管其姿态。
 * @returns 参与者标识，首个为主角。没有邻居时返回空数组。
 */
export default function socialize(actors: IActor[], stage: IStage, source?: ISource): TPetKind[] {
  const pair = choosePair(actors, source?.kind);

  if (!pair) {
    return [];
  }

  const [
    story,
    first,
    second
  ] = source ? [
    reactions[source.action],
    ...pair
  ] as const : chooseStory(...pair);

  const a = new Performer(stage, first, Boolean(source));

  const b = new Performer(stage, second);

  const cast = [
    a,
    b
  ];

  if (story === "parade" || story === "copy") {
    invite(actors, cast, story === "parade");
  }

  switch (story) {
    case "fetch":
    case "ball": {
      ball(a, b, story === "fetch");

      break;
    }
    case "tag":
    case "ride":
    case "slide":
    case "orbit": {
      travel(a, b, story);

      break;
    }
    case "chestnut":
    case "seed": {
      forage(a, b, story === "chestnut");

      break;
    }
    case "echo":
    case "copy": {
      chorus(cast, story === "echo");

      break;
    }
    case "parade":
    case "waddle": {
      parade(cast, story === "waddle");

      break;
    }
    default: {
      encounter(a, b, story);
    }
  }

  for (const player of cast) {
    returnHome(player);
  }

  return cast.map(player => {
    return player.actor.kind;
  });
}
