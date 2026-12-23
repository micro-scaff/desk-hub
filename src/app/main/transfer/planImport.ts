import {
  randomUUID
} from "node:crypto";
import {
  isDeepStrictEqual
} from "node:util";

import {
  mergeHome
} from "@/modules/pets/domain";
import {
  defaultSettings,
  normalizeShortcut
} from "@/settings/schema";
import normalizeRefreshShortcut from "@/settings/schema/normalizeRefreshShortcut";
import type {
  IImportPreview
} from "@/shared/contracts/transfer";

import type ICsvSnapshot from "./ICsvSnapshot";
import type ISnapshot from "./ISnapshot";

interface IMerge<T> {
  values: T[];
  added: number;
  updated: number;
  changed: string[];
}

/** 按编号合并，原有条目保留位置，新增条目按文件顺序放在前面。 */
function merge<T extends { id: string }>(local: T[], incoming: T[], optionalText?: keyof T): IMerge<T> {
  const existing = new Map(local.map(item => {
    return [
      item.id,
      item
    ];
  }));

  const additions: T[] = [];

  const changed: string[] = [];

  for (const item of incoming) {
    const previous = existing.get(item.id);

    if (!previous) {
      additions.push(item);

      continue;
    }

    // 旧 CSV 没有 Markdown 字段。只有文件明确提供正文（包括空字符串）才覆盖本机内容。
    const next = optionalText && item[optionalText] === undefined && previous[optionalText] !== undefined ? {
      ...item,
      [optionalText]: previous[optionalText]
    } : item;

    if (!isDeepStrictEqual(previous, next)) {
      existing.set(item.id, next);
      changed.push(item.id);
    }
  }

  return {
    values: [
      ...additions,
      ...existing.values()
    ],
    added: additions.length,
    updated: changed.length,
    changed
  };
}

interface IPlan {
  preview: IImportPreview;
  base: ISnapshot;
  next: ISnapshot;
  changedNotes: string[];
}

export default function planImport(base: ISnapshot, file: ICsvSnapshot, name: string, mac: boolean): IPlan {
  const tasks = merge(base.tasks, file.tasks, "description");

  const calendar = merge(base.calendar, file.calendar, "subtitle");

  const notes = merge(base.notes, file.notes);

  const shortcut = normalizeShortcut(file.settings.shortcut, mac);

  const capture = shortcut ?? base.settings.shortcut;

  const refresh = normalizeRefreshShortcut(file.settings.refreshShortcut, mac);

  // 两个按键分别回退时可能产生新的冲突。优先保留全局截图键。
  const local = base.settings.refreshShortcut === capture ? defaultSettings.refreshShortcut(capture) : base.settings.refreshShortcut;

  const settings = {
    ...base.settings,
    ...file.settings,
    enabled: {
      ...base.settings.enabled,
      ...file.settings.enabled
    },
    appearance: {
      ...base.settings.appearance,
      ...file.settings.appearance
    },
    shortcut: capture,
    refreshShortcut: refresh && refresh !== capture ? refresh : local
  };

  const items: IImportPreview["items"] = [];

  const collections = {
    tasks,
    calendar,
    notes
  };

  for (const key of [
    "tasks",
    "calendar",
    "notes"
  ] as const) {
    const {
      added, updated
    } = collections[key];

    items.push({
      key,
      total: file[key].length,
      added,
      updated
    });
  }

  const pets = mergeHome(base.pets, file.pets, Date.now());

  const petUpdate = file.pets && base.pets && !isDeepStrictEqual(pets, base.pets);

  items.push({
    key: "settings",
    total: 1,
    added: 0,
    updated: Number(!isDeepStrictEqual(settings, base.settings))
  }, {
    key: "pets",
    total: Number(Boolean(file.pets)),
    added: Number(Boolean(file.pets && !base.pets)),
    updated: petUpdate ? 1 : 0
  });

  return {
    preview: {
      token: randomUUID(),
      name,
      items,
      shortcutKept: !shortcut || (file.settings.refreshShortcut !== undefined && !refresh)
    },
    base,
    changedNotes: notes.changed,
    next: {
      tasks: tasks.values,
      calendar: calendar.values,
      notes: notes.values,
      settings,
      pets
    }
  };
}
