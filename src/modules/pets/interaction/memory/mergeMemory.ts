/**
 * 合并可迁移的互动记忆，恢复旧备份时避免丢失礼物和重复累计。
 */
import type IMemory from "./IMemory";

/**
 * 合并统计摘要，次数取各自最大值，窝点取较新访问记录中的有效位置。
 * @param local 本机记录。
 * @param incoming 备份记录，旧版可缺省。
 * @returns 可重复导入的统计摘要。
 */
export default function mergeMemory(local: IMemory, incoming: IMemory = {}): IMemory {
  const memory = {
    ...local,
    ...incoming
  };

  for (const key of [
    "touches",
    "last"
  ] as const) {
    if (local[key] !== undefined) {
      memory[key] = Math.max(local[key], incoming[key] ?? 0);
    }
  }

  if (local.nest && (local.last ?? 0) > (incoming.last ?? 0)) {
    memory.nest = local.nest;
  }

  for (const key of [
    "games",
    "gifts",
    "friends"
  ] as const) {
    const current = local[key];

    if (!current) {
      continue;
    }

    const combined: Record<string, number> = {
      ...incoming[key]
    };

    for (const [
      name,
      value
    ] of Object.entries(current)) {
      combined[name] = Math.max(combined[name] ?? 0, value);
    }

    memory[key] = combined;
  }

  return memory;
}
