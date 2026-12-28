/**
 * 将 XML 会归一化或丢弃的字符转为 OOXML 转义，保留原始换行及字面转义文本。
 * @param value 原始单元格文本。
 * @returns 可由 Excel 和读取器无损还原的文本。
 */
export default function cellText(value: string): string {
  return value.replaceAll(/_(?=x[\dA-Fa-f]{4}_)/gu, "_x005F_").replaceAll(/[\p{Cc}\u{FFFE}\u{FFFF}]/gu, character => {
    if (character === "\n" || character === "\t") {
      return character;
    }

    return `_x${(character.codePointAt(0) ?? 0).toString(16).toUpperCase().padStart(4, "0")}_`;
  });
}
