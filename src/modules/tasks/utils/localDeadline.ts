function pad(value: number): string {
  return String(value).padStart(2, "0");
}

/**
 * 按本地分钟表示截止时间，回拨后的重复时段保留偏移，避免解析成第一次出现的同一时分。
 * @param date 目标时刻，或编辑前的截止时刻。
 * @param edited 编辑器选中的本地日期与时分。
 * @returns 普通本地时间，或能区分重复时段的 ISO 时间。
 */
export default function localDeadline(date: Date, edited?: string): string {
  const minutes = date.getTimezoneOffset();

  const local = edited ?? new Date(date.getTime() - minutes * 60_000).toISOString().slice(0, 16);

  if (new Date(local).getTimezoneOffset() === minutes) {
    return local;
  }

  const offset = Math.abs(minutes);

  const qualified = `${local}${minutes > 0 ? "-" : "+"}${pad(Math.floor(offset / 60))}:${pad(offset % 60)}`;

  // 改到其他日期或时段时，不把之前的偏移强加到新的本地时间。
  return new Date(qualified).getTimezoneOffset() === minutes ? qualified : local;
}
