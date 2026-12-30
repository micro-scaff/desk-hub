import t from "@/i18";

/**
 * 按输入顺序展开页码范围并去重。
 * @param range 用户输入的页码，留空表示全部页面。
 * @param count 文档总页数。
 * @returns 从 1 开始的原始页码列表。
 */
export default function pageNumbers(range: string, count: number): number[] {
  if (count < 1) {
    throw new Error(t("common:noDocumentPages"));
  }

  if (!range.trim()) {
    return Array.from({
      length: count
    }, (_value, index) => {
      return index + 1;
    });
  }

  const pages = new Set<number>();

  for (const part of range.split(/[,，、]/)) {
    const match = (/^\s*(\d+)(?:\s*[-—–至]\s*(\d+))?\s*$/).exec(part);

    if (!match) {
      throw new Error(t("common:invalidPageRange"));
    }

    const first = Number(match[1]);

    const last = Number(match[2] ?? first);

    if (first < 1 || first > last || last > count) {
      throw new Error(t("common:pageRangeBounds", {
        total: count
      }));
    }

    for (let page = first; page <= last; page++) {
      pages.add(page);
    }
  }

  return [
    ...pages
  ];
}
