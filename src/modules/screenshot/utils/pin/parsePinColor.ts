/**
 * 解析支持的十六进制或 RGB 颜色，避免将普通文字当成色值。
 * @param text 可能包含颜色值的文字。
 * @returns 统一的 #rrggbbaa 色值，格式不匹配时返回 undefined。
 */
export default function parsePinColor(text: string): string | undefined {
  const value = text.trim().toLowerCase();

  if ((/^#(?:[0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/).test(value)) {
    const hex =
      value.length < 6
        ? value.
            slice(1).
            split("").
            map(c => {
              return c + c;
            }).
            join("")
        : value.slice(1);

    return `#${hex.padEnd(8, "f")}`;
  }

  const rgb = (/^rgba?\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})(?:\s*,\s*(0?\.\d+|0|1(?:\.0+)?))?\s*\)$/).exec(value);

  if (!rgb) {
    return;
  }

  const values = rgb.slice(1, 4).map(Number);

  values.push(Math.round(Number(rgb[4] ?? 1) * 255));

  if (
    values.some(v => {
      return v > 255;
    })
  ) {
    return;
  }

  return `#${values.
      map(v => {
        return v.toString(16).padStart(2, "0");
      }).
      join("")}`;
}
