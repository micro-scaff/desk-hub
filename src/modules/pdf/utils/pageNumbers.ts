/** 页码按用户填写的顺序展开并去重，未填写时使用全部页。 */
export default function pageNumbers(range: string, count: number): number[] {
  if (count < 1) {
    throw new Error("这份 PDF 中没有可用的页面。");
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
      throw new Error("请按 1-3, 5, 7 的格式填写页码。");
    }

    const first = Number(match[1]);

    const last = Number(match[2] ?? first);

    if (first < 1 || first > last || last > count) {
      throw new Error(`页码须在 1 到 ${count} 之间，且结束页不能小于起始页。`);
    }

    for (let page = first; page <= last; page++) {
      pages.add(page);
    }
  }

  return [
    ...pages
  ];
}
