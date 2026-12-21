import {
  describeError
} from "@/shared/utils/image";
import {
  pageNumbers
} from "@/shared/utils/pdf";

import type {
  IOfficeItem
} from "../types";

interface IPlan {
  item: IOfficeItem;
  stem: string;
  pages: number[];
}

function safeStem(name: string): string {
  const base = name.normalize().replace(/\.[^.]+$/, "").replaceAll(/[\\/:*?"<>|\p{Cc}]/gu, "_").replaceAll(/^[. ]+|[. ]+$/g, "") || "文档";

  let stem = (/^(?:con|prn|aux|nul|com\d|lpt\d)(?:\.|$)/i).test(base) ? "_" : "";

  const encoder = new TextEncoder();

  // 按 UTF-8 字节为页码和同名后缀保留空间，避免截断中文或表情符号。
  for (const character of base) {
    if (encoder.encode(stem + character).length > 200) {
      break;
    }

    stem += character;
  }

  return stem;
}

/** 导出前一并校验各文件页码，避免写到一半才发现越界。去重同时考虑大小写和清理后的文件名。 */
export default function exportPlan(items: IOfficeItem[]): IPlan[] {
  if (items.length === 0) {
    throw new Error("请先添加文档。");
  }

  const names = new Set<string>();

  return items.map(item => {
    const base = safeStem(item.name);

    let stem = base;

    let index = 1;

    while (names.has(stem.toLowerCase())) {
      stem = `${base} (${++index})`;
    }

    names.add(stem.toLowerCase());

    try {
      return {
        stem,
        item,
        pages: pageNumbers(item.range, item.pages)
      };
    } catch (error) {
      throw new Error(`「${item.name}」${describeError(error)}`, {
        cause: error
      });
    }
  });
}
