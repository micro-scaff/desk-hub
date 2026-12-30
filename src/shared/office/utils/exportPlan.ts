import {
  describeError
} from "@/shared/utils/image";
import {
  pageNumbers
} from "@/shared/pdf/utils";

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

/**
 * 导出前统一校验页码范围，并按清理后的文件名忽略大小写处理重名。
 * @param items 按导出顺序排列的文档和各自的页码范围。
 * @returns 每个源文档对应的文件名主干及按输入顺序展开的页码。
 */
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
