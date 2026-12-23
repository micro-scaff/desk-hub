import {
  clamp
} from "@/shared/utils/geometry";

import type IPetStats from "../types/IPetStats";
import type {
  IPet,
  TCareAction
} from "../types";
import petRules from "./petRules";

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
  valid: (pet: Partial<IPetStats>): boolean => {
    return fields.every(({
      key
    }) => {
      const value = pet[key];

      return typeof value === "number" && Number.isSafeInteger(value) && value >= min && value <= max;
    });
  },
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
