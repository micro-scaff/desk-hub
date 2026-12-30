import t from "@/i18";

import type {
  TPetKind
} from "../../types";

const areas: Partial<Record<TPetKind, Record<string, string>>> = {
  parrot: {
    base: "feathers",
    ink: "wings",
    nose: "beak",
    tip: "tail",
    fluffy: "crest"
  },
  turtle: {
    base: "skin",
    ink: "shellMarks",
    chest: "neck",
    belly: "plastron",
    paws: "feet",
    tip: "shell"
  }
};

/**
 * 将存档字段转成对应物种的外观部位名称。
 * @param kind 当前物种。
 * @param key 外观字段名。
 * @returns 当前语言的部位名称。
 */
export default function region(kind: TPetKind, key: string): string {
  return t(`pets:avatarArt_${areas[kind]?.[key] ?? key}`);
}
