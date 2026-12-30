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
import {
  toolIds
} from "@/shared/contracts/tools";
import normalizeRefreshShortcut from "@/settings/schema/normalizeRefreshShortcut";
import type {
  IImportPreview
} from "@/shared/contracts/transfer";

import type IImportSnapshot from "./IImportSnapshot";
import type ISnapshot from "./ISnapshot";

interface IMerge<T> {
  values: T[];
  added: number;
  updated: number;
  changed: string[];
}

/**
 * 按编号合并，原有条目保留位置，新增条目按文件顺序放在前面。
 * @param local 本机已有记录。
 * @param incoming 按工作表顺序读取的记录。
 * @param optionalText 导入值缺失时沿用本机内容的可选文本字段。
 * @returns 合并结果、新增与更新数量以及受影响的记录标识。
 */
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

    // 文件可能没有 Markdown 字段。只有文件明确提供正文（包括空字符串）才覆盖本机内容。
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

/**
 * 为文件已包含的类别生成合并预览，缺失类别保留本机数据。
 * @param base 本机完整快照。
 * @param file 已通过校验的迁移数据。
 * @param name 预览中的文件名。
 * @param mac 目标系统是否为 macOS。
 * @returns 合并结果、统计和提交时的基准快照。
 */
export default function planImport(base: ISnapshot, file: IImportSnapshot, name: string, mac: boolean): IPlan {
  const incomingSettings = file.settings ?? base.settings;

  const tasks = merge(base.tasks, file.tasks ?? [], "description");

  const calendar = merge(base.calendar, file.calendar ?? [], "subtitle");

  const notes = merge(base.notes, file.notes ?? []);

  const shortcut = normalizeShortcut(incomingSettings.shortcut, mac);

  const capture = shortcut ?? base.settings.shortcut;

  const refresh = normalizeRefreshShortcut(incomingSettings.refreshShortcut, mac);

  // 两个按键分别回退时可能产生新的冲突。优先保留全局截图键。
  const local = base.settings.refreshShortcut === capture ? defaultSettings.refreshShortcut(capture) : base.settings.refreshShortcut;

  const settings = {
    ...base.settings,
    ...incomingSettings,
    appearance: {
      ...base.settings.appearance,
      ...incomingSettings.appearance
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
      total: file[key]?.length ?? 0,
      added,
      updated,
      ...((file[key] === undefined) && {
        missing: true
      })
    });
  }

  const pets = mergeHome(base.pets, file.pets ?? null, Date.now());

  const petUpdate = file.pets && base.pets && !isDeepStrictEqual(pets, base.pets);

  items.push({
    key: "settings",
    total: file.settings ? 1 : 0,
    added: 0,
    updated: file.settings ? Number(!isDeepStrictEqual(settings, base.settings)) : 0,
    ...((file.settings === undefined) && {
      missing: true
    })
  }, {
    key: "pets",
    total: Number(Boolean(file.pets)),
    added: Number(Boolean(file.pets && !base.pets)),
    updated: petUpdate ? 1 : 0,
    ...((file.pets === undefined) && {
      missing: true
    })
  });

  return {
    preview: {
      token: randomUUID(),
      name,
      items,
      disabledTools: toolIds.filter(id => {
        return base.settings.enabled[id] && settings.enabled[id] === false;
      }),
      shortcutKept: Boolean(file.settings) && (!shortcut || (incomingSettings.refreshShortcut !== undefined && !refresh))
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
