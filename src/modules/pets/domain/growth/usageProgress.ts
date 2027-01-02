/** 统计有效使用天数并生成当前阶段的成长提示。 */
import t from "../../i18";
import type {
  IPet,
  IPetUsage
} from "../../types";
import getGrowth from "./getGrowth";
import localDate from "../../utils/date/localDate";
import petRules from "../../config/petRules";

interface IProgress {
  label: string;
  count: number;
  hours: number;
  hint: string;
}

/**
 * 显示今日有效使用、累计折算陪伴时数，以及进入下一阶段还需要什么。
 * @param pet 当前宠物。
 * @param usage 所有宠物共享的使用进度。
 * @param now 当前本地时间戳。
 * @returns 成长阶段、今日次数、累计折算时数与升级提示。
 */
export default function usageProgress(pet: IPet, usage: IPetUsage, now: number): IProgress {
  const date = localDate(now);

  const {
    minDailyUses, creditHoursPerDay
  } = petRules.usage;

  const pending = usage.pending?.date === date ? usage.pending.count : 0;

  const count = usage.days.includes(date) ? minDailyUses : pending;

  const hours = usage.days.length * creditHoursPerDay;

  const {
    stage, label
  } = getGrowth(pet, usage);

  const days = Math.max(0, petRules.activeDays - usage.days.length);

  const xp = (stage === 0 ? petRules.growing : petRules.adult) - pet.xp;

  let hint: string;

  if (stage === 2) {
    hint = t("pets:adult");
  } else if (stage === 0) {
    hint = t("pets:untilGrowing", {
      xp
    });
  } else if (days === 0) {
    hint = t("pets:onlyXp", {
      xp
    });
  } else if (xp > 0) {
    hint = t("pets:untilAdult", {
      xp,
      days
    });
  } else if (days === 1 && count < minDailyUses) {
    hint = t("pets:adultToday", {
      times: minDailyUses - count,
      name: pet.name
    });
  } else {
    hint = t("pets:onlyDays", {
      days
    });
  }

  return {
    label,
    count,
    hours,
    hint
  };
}
