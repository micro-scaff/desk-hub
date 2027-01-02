/** 按物种标注的翻滚分格划分手工轮廓，保留每龄的独立视角数量。 */
import type ISheetRegions from "../types/ISheetRegions";

/**
 * 确认分格标注覆盖三个年龄，每个年龄拥有四至八个视角。
 * @param rows 从分格文件解析出的标注。
 * @returns 是否满足画板行列要求。
 */
function validRows(rows: unknown): rows is unknown[][] {
  return Array.isArray(rows) && rows.length === 3 && rows.every(row => {
    return Array.isArray(row) && row.length >= 4 && row.length <= 8;
  });
}

/**
 * 校验单格边界的像素坐标格式。
 * @param rect 从画板中读出的分格标注。
 * @returns 是否包含左、上、右、下四个整数坐标。
 */
function validRect(rect: unknown): rect is [number, number, number, number] {
  return Array.isArray(rect) && rect.length === 4 && rect.every(value => {
    return Number.isSafeInteger(value);
  });
}

/**
 * 对手工指定的分格建立和自动分割相同的像素归属，坐标为原稿像素的半开区间。
 * @param data 四通道画板。
 * @param width 画板宽度。
 * @param rows 每龄从左到右的 [左, 上, 右, 下] 像素边界。
 * @returns 单体边界与像素编号。
 */
export default function sheetCuts(data: Uint8Array, width: number, rows: unknown): ISheetRegions {
  if (!validRows(rows)) {
    throw new Error("翻滚原画应有三个年龄，每龄四至八个视角");
  }

  const labels = new Uint8Array(data.length / 4);

  const parts: ISheetRegions["parts"] = [];

  for (const rect of rows.flat()) {
    if (!validRect(rect)) {
      throw new Error(`翻滚分格越界 ${rect}`);
    }

    const [
      x0,
      y0,
      x1,
      y1
    ] = rect;

    if (x0 < 0 || y0 < 0 || x0 >= x1 || y0 >= y1 || x1 > width || y1 * width > labels.length) {
      throw new Error(`翻滚分格越界 ${rect}`);
    }

    const part = {
      left: x1,
      right: x0,
      top: y1,
      bottom: y0
    };

    parts.push(part);

    for (let n = 0; n < (y1 - y0) * (x1 - x0); n++) {
      const x = x0 + n % (x1 - x0);

      const y = y0 + Math.floor(n / (x1 - x0));

      const i = y * width + x;

      if (data[4 * i + 3] > 2) {
        if (labels[i] > 0) {
          throw new Error(`翻滚分格重复包含相同部位 ${rect}`);
        }

        labels[i] = parts.length;
        part.left = Math.min(part.left, x);
        part.right = Math.max(part.right, x);
        part.top = Math.min(part.top, y);
        part.bottom = Math.max(part.bottom, y);
      }
    }

    if (part.left >= part.right || part.top >= part.bottom) {
      throw new Error(`空白翻滚视角 ${rect}`);
    }
  }

  return {
    labels,
    parts,
    counts: rows.map(row => {
      return row.length;
    })
  };
}
