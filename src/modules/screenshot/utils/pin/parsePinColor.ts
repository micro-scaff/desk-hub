/** 规整到 #rrggbbaa，避免把普通单词或任意 CSS 作为颜色。 */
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
