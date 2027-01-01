/**
 * 在刚读取的独立档案快照中记录一次桌面互动，拒绝传入任意存档字段。
 */
import kinds from "../../species/kinds";
import type {
  IPet,
  IPetHome,
  TPetKind
} from "../../types";
import games from "./games";
import gifts from "./gifts";
import type TMemoryEvent from "./TMemoryEvent";
import validMemory from "./validMemory";

/**
 * 每次计数只增加一次，避免大数超过安全整数范围。
 * @param value 原记录。
 * @returns 新次数。
 */
function increase(value = 0): number {
  return Math.min(value + 1, Number.MAX_SAFE_INTEGER);
}

/**
 * 按种类更新用户偏好，双宠互动同时更新双方，保存时统一提交。
 * @param home 本轮待写入的家庭档案。
 * @param kind 主动参与的宠物。
 * @param event 一次桌面互动。
 * @param now 主进程时间戳，单位为毫秒。
 * @returns {void} 无返回值。
 */
export default function recordMemory(home: IPetHome, kind: TPetKind, event: TMemoryEvent, now: number): void {
  const pet = home[kind];

  const memory = {
    ...pet?.memory
  };

  if (!kinds.includes(kind) || !pet?.roaming || !pet.interaction || !event || typeof event !== "object") {
    throw new Error("当前宠物不可互动。");
  }

  let partner: IPet | undefined;

  switch (event.type) {
    case "touch": {
      memory.touches = increase(memory.touches);

      break;
    }
    case "visit": {
      memory.last = now;

      break;
    }
    case "game": {
      if (!games.includes(event.game)) {
        throw new Error("未知小游戏。");
      }

      memory.games = {
        ...memory.games,
        [event.game]: increase(memory.games?.[event.game])
      };

      break;
    }
    case "gift": {
      const choices: readonly string[] = gifts[kind];

      if (!choices.includes(event.gift)) {
        throw new Error("这只宠物没有这种礼物。");
      }

      memory.gifts = {
        ...memory.gifts,
        [event.gift]: increase(memory.gifts?.[event.gift])
      };

      break;
    }
    case "friend": {
      partner = home[event.friend];

      if (event.friend === kind || !kinds.includes(event.friend) || !partner?.roaming || !partner.interaction) {
        throw new Error("互动伙伴不可用。");
      }

      memory.friends = {
        ...memory.friends,
        [event.friend]: increase(memory.friends?.[event.friend])
      };

      break;
    }
    case "nest": {
      const {
        x, y
      } = event;

      if (!Number.isFinite(x) || !Number.isFinite(y) || x < 0 || y < 0 || x > 1 || y > 1) {
        throw new Error("窝点超出桌面范围。");
      }

      const previous = memory.nest;

      const nearby = previous && Math.hypot(previous.x - x, previous.y - y) <= 0.09;

      // 重复落在相近区域才记作偏好。偶然拖到别处不会立即覆盖已熟悉的窝点。
      memory.nest = !nearby && previous && previous.count > 1 ? {
        ...previous,
        count: previous.count - 1
      } : {
        x,
        y,
        count: nearby ? Math.min(5, previous.count + 1) : 1
      };

      break;
    }
    default: {
      throw new Error("互动类型无效。");
    }
  }

  if (!validMemory(kind, memory)) {
    throw new Error("互动记忆数据无效。");
  }

  if (partner) {
    const friends = partner.memory?.friends;

    partner.memory = {
      ...partner.memory,
      friends: {
        ...friends,
        [kind]: increase(friends?.[kind])
      }
    };
  }

  pet.memory = memory;
}
