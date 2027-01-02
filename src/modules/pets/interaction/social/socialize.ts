/**
 * 用同一舞台排演一组桌面小故事，来源宠物的照顾、手势和成长状态保持不变。
 */
import type {
  TPetKind
} from "../../types";
import type {
  IActor,
  IStage
} from "../index";
import Performer from "./Performer";
import ball from "./ball";
import castStory from "./castStory";
import chorus from "./chorus";
import encounter from "./encounter";
import forage from "./forage";
import meet from "./meet";
import parade from "./parade";
import travel from "./travel";
import type TStory from "./TStory";
import returnHome from "./returnHome";
import butterfly from "./butterfly";
import duet from "./duet";
import gift from "./gift";
import leapfrog from "./leapfrog";
import peekaboo from "./peekaboo";
import welcome from "./welcome";

const games = {
  butterfly,
  duet,
  gift,
  leapfrog,
  peekaboo
};

const stationaryStarts = new Set([
  "copy",
  "echo",
  "parade",
  "waddle"
]);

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
 * 同步编排各角色的动作，只把实际参与演出的宠物交给调用方记录。
 * @param actors 已过滤冲突状态的角色，包含可选的事件来源。
 * @param stage 当前桌面的场景时钟。
 * @param source 自动结伴类型或外部事件，外部事件的发起者只提供位置。
 * @param recent 当前桌面的轮换记录，自动结伴和拖放互动共用。
 * @returns 参与者标识，首个为主角。没有邻居时返回空数组。
 */
export default function socialize(actors: IActor[], stage: IStage, source?: Parameters<typeof castStory>[1], recent?: TStory[]): TPetKind[] {
  const selected = castStory(actors, source, recent);

  if (!selected) {
    return [];
  }

  const [
    story,
    first,
    second
  ] = selected;

  const a = new Performer(stage, first, typeof source === "object");

  const b = new Performer(stage, second);

  const cast = [
    a,
    b
  ];

  if (story === "parade" || story === "copy") {
    invite(actors, cast, story === "parade");
  }

  // 模仿和排队本来从站位直接开始，远处的伙伴先走到一起。
  if (source === "visit" && (first.movable || second.movable) && stationaryStarts.has(story)
    && Math.hypot(a.x - b.x, a.y - b.y) > a.size + b.size) {
    meet(a, b, 1);
  }

  switch (story) {
    case "butterfly":
    case "duet":
    case "gift":
    case "leapfrog":
    case "peekaboo": {
      games[story](a, b);

      break;
    }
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
      if (story === "greet" && (source === "welcome" || source === "visit")) {
        welcome(a, b);
      } else {
        encounter(a, b, story);
      }
    }
  }

  for (const player of cast) {
    returnHome(player);
  }

  if (recent && typeof source !== "object") {
    const previous = recent.indexOf(story);

    if (previous !== -1) {
      recent.splice(previous, 1);
    }

    recent.push(story);

    if (recent.length > 5) {
      recent.shift();
    }
  }

  return cast.map(player => {
    return player.actor.kind;
  });
}
