// 部分打印驱动会把简体汉字编码为外观相同的偏旁，搜索和粘贴时会失配。
// 这些常用简化字在 Unicode 兼容性规范化后仍是偏旁，需要单独处理。
const simplified: Record<string, string> = {
  "⻄": "西",
  "⻅": "见",
  "⻆": "角",
  "⻉": "贝",
  "⻋": "车",
  "⻓": "长",
  "⻔": "门",
  "⻘": "青",
  "⻚": "页",
  "⻛": "风",
  "⻜": "飞",
  "⻝": "食",
  "⻢": "马",
  "⻣": "骨",
  "⻤": "鬼",
  "⻥": "鱼",
  "⻦": "鸟",
  "⻨": "麦",
  "⻩": "黄",
  "⻬": "齐",
  "⻮": "齿",
  "⻰": "龙",
  "⻳": "龟"
};

/**
 * 只转换部首字符，保留序号、日期、单位与全角标点原样。
 * @param text 原始文本。
 * @returns 已转换的文本。
 */
export default function normalizeText(text: string): string {
  return text.replaceAll(/\p{Radical}/gu, symbol => {
    return simplified[symbol] ?? symbol.normalize("NFKC");
  });
}
