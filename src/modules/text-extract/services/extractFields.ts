import t from "@/i18";
import type ITextResult from "@/shared/utils/text/ITextResult";
import fieldPatterns from "@/shared/utils/text/fieldPatterns";

const patterns = {
  ...fieldPatterns,
  url: /(?:https?:\/\/|www\.)[^\s<>"'，。；、！？：‘’“”()（）【】]+/giu,
  postcode: /(?<!\d)\d{6}(?!\d)/gu
};

interface IMatch {
  offset: number;
  value: string;
  key: string;
}

/**
 * 按原文位置提取所选字段，重叠命中时优先保留起点更早或同起点更长的值。
 * @param input 待检索的原始文本。
 * @param options 需要提取的字段类型及是否自动去重。
 * @returns 每行一个字段的文本及实际提取条数。
 */
export default function extractFields(input: string, options: ReadonlySet<string>): ITextResult {
  const matches: IMatch[] = [];

  for (const [
    key,
    pattern
  ] of Object.entries(patterns)) {
    if (!options.has(key)) {
      continue;
    }

    for (const match of input.matchAll(pattern)) {
      const value = key === "url" ? match[0].replace(/[.,;!?]+$/u, "") : match[0];

      matches.push({
        offset: match.index,
        key,
        value
      });
    }
  }

  matches.sort((a, b) => {
    return a.offset - b.offset || b.value.length - a.value.length;
  });

  const values: string[] = [];

  const seen = new Set<string>();

  let end = 0;

  for (const {
    offset, value, key
  } of matches) {
    if (offset < end) {
      continue;
    }

    end = offset + value.length;

    // 比较号码时忽略分隔符、国家码和末尾 X 的大小写，输出保留首次出现的写法。
    const digits = value.replaceAll(/[ -]/gu, "");

    const identity = key === "phone" ? digits.slice(-11) : (key === "id" ? digits.toUpperCase() : value);

    if (!options.has("unique") || !seen.has(identity)) {
      values.push(value);
      seen.add(identity);
    }
  }

  return {
    output: values.join("\n"),
    summary: t("text-extract:summary", {
      count: values.length
    })
  };
}
