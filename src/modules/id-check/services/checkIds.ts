import t from "@/i18";
import type ITextResult from "@/shared/utils/text/ITextResult";

import checkId from "./checkId";

/** 原始行号方便对照名单。输出采用制表符分列，只对通过校验的行展示派生信息。 */
export default function checkIds(input: string, options: ReadonlySet<string>): ITextResult {
  const today = new Date(Date.now() + 8 * 3_600_000).toISOString().slice(0, 10);

  const rows: string[] = [];

  let total = 0;

  let errors = 0;

  for (const [
    index,
    line
  ] of input.split(/\r\n?|\n/).entries()) {
    const value = line.trim().replaceAll(/[ \t]/gu, "").toUpperCase();

    if (!value) {
      continue;
    }

    total++;
    const {
      error, birth, gender
    } = checkId(value, today);

    if (error) {
      errors++;
    } else if (options.has("onlyErrors")) {
      continue;
    }

    const hidden = value.length >= 12 ? `${value.slice(0, 3)}***********${value.slice(-4)}` : "****";

    const shown = options.has("reveal") ? value : hidden;

    const fields = [
      String(index + 1),
      shown,
      error ?? t("id-check:passed")
    ];

    if (options.has("details") && !error) {
      fields.push(birth ?? "", gender ?? "");
    }

    rows.push(fields.join("\t"));
  }

  return {
    emptyHint: errors === 0 && options.has("onlyErrors") && input.trim() ? t("id-check:noInvalidEntries") : undefined,
    output: rows.join("\n"),
    summary: t("id-check:summary", {
      passed: total - errors,
      errors
    })
  };
}
