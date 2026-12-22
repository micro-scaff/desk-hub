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

/** 先收集命中位置再统一排序。相同起点优先保留完整匹配，防止把身份证前六位再次提取为邮编。 */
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
