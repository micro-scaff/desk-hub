import t from "@/i18";
import type ITextResult from "@/shared/utils/text/ITextResult";

/** 先统一换行符，再处理行内空白，去重时保留首次出现的顺序。 */
export default function cleanText(input: string, options: ReadonlySet<string>): ITextResult {
  let lines = input.split(/\r\n?|\n/).map(line => {
    let text = line;

    if (options.has("hidden")) {
      text = text.replaceAll(/[\u{AD}\u{200B}\u{2060}\u{FEFF}]/gu, "");
    }

    if (options.has("halfWidth")) {
      // eslint-disable-next-line regexp/no-obscure-range -- 仅转换全角数字和字母，保留中文标点。
      text = text.replaceAll(/[０-９Ａ-Ｚ]/giu, value => {
        return value.normalize("NFKC");
      });
    }

    if (options.has("trim")) {
      text = text.trim();
    }

    if (options.has("noSpaces")) {
      return text.replaceAll(/\s+/gu, "");
    }

    return options.has("spaces") ? text.replaceAll(/\s+/gu, " ") : text;
  });

  if (options.has("blanks")) {
    lines = lines.filter(line => {
      return line.trim();
    });
  }

  if (options.has("unique")) {
    lines = [
      ...new Set(lines)
    ];
  }

  const output = lines.join(options.has("join") ? "" : "\n");

  return {
    output,
    summary: input === output ? t("text-clean:unchanged") : t("text-clean:summary", {
      count: output.length
    })
  };
}
