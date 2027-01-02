/** 为照顾、提醒和存档校验提供一致的状态范围。 */
import clamp from "../../utils/math/clamp";
import type IPetStats from "../../types/pet/IPetStats";
import type {
  IPet,
  TCareAction
} from "../../types";
import petRules from "../../config/petRules";

const {
  min, max, decay
} = petRules.stats;

const fields = [
  {
    key: "fullness",
    action: "feed"
  },
  {
    key: "mood",
    action: "play"
  },
  {
    key: "energy",
    action: "rest"
  }
] as const satisfies readonly { key: keyof IPetStats;
action: TCareAction; }[];

/**
 * 庭院和提醒共用的状态定义。自然消耗与照顾结果统一限制在配置范围内。
 */
const petStats = {
  fields,
  min,
  max,
  initial: petRules.initial,
  intervalMs: decay.intervalMinutes * 60_000,

  /**
   * 检查宠物的每项状态值是否均为允许范围内的整数。
   * @param pet 待校验的宠物状态。
   * @returns 所有状态是否完整且有效。
   */
  valid: (pet: Partial<IPetStats>): boolean => {
    return fields.every(({
      key
    }) => {
      const value = pet[key];

      return typeof value === "number" && Number.isSafeInteger(value) && value >= min && value <= max;
    });
  },

  /**
   * 按指定次数累计状态变化，并将每项数值限制在允许范围内。
   * @param current 变化前的宠物档案。
   * @param changes 单次操作对各项状态的增减量。
   * @param times 累计次数，默认一次。
   * @returns 保留原档案其他信息的新档案。
   */
  change: (current: IPet, changes: IPetStats, times = 1): IPet => {
    const next = {
      ...current
    };

    for (const {
      key
    } of fields) {
      next[key] = clamp(current[key] + changes[key] * times, min, max);
    }

    return next;
  },
  loss: decay.loss
};

export default petStats;
