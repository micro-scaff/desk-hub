/** 校验迁移工作簿正文中的本地地址与嵌入图片。 */
import type ExcelJS from "exceljs";

import markdownPng from "@/shared/markdown/main/markdownPng";
import isMarkdownImage from "@/shared/markdown/utils/isMarkdownImage";
import type {
  TTransferKey
} from "@/shared/contracts/transfer";

import type ITransferImage from "../ITransferImage";
import recordImagePaths from "../images/recordImagePaths";
import type TRecordRows from "./TRecordRows";
import format from "./format";

/**
 * 按路径列和图片锚点读取嵌入的 PNG，拒绝无引用资源、重复映射及缺失原图。
 * @param book 来源工作簿。
 * @param owners 每个 Excel 行对应的业务记录。
 * @returns 原图及实际引用类别。
 */
export default async function readImages(book: ExcelJS.Workbook, owners: Map<TTransferKey, TRecordRows>): Promise<ITransferImage[]> {
  const images = new Map<string, ITransferImage>();

  for (const key of [
    "tasks",
    "calendar",
    "notes"
  ] as const) {
    const schema = format.sheets[key];

    const sheet = book.getWorksheet(schema.name);

    if (!sheet) {
      continue;
    }

    const column = schema.fields.length + 3;

    const drawings = sheet.getImages();

    const used = new Map<object, Set<string>>();

    const allowed = new Map<object, Set<string>>();

    const records = owners.get(key);

    const uniqueRecords = new Set(records?.values());

    // 同一记录可有多段正文或多行图片。即使没有嵌入图片，也要检查正文引用是否合法。
    for (const owner of uniqueRecords) {
      const paths = recordImagePaths(owner, key);

      if (paths.length > 0) {
        allowed.set(owner, new Set(paths));
      }
    }

    const rows: number[] = [];

    sheet.getColumn(column).eachCell((cell, row) => {
      if (row > 2 && cell.value !== null) {
        rows.push(row);
      }
    });

    for (const row of rows) {
      const path = sheet.getCell(row, column).value;

      const owner = records?.get(row);

      if (!owner) {
        throw new Error(`${sheet.name}第 ${row} 行的图片未归属业务记录。`);
      }

      const seen = used.get(owner) ?? new Set<string>();

      if (!isMarkdownImage(path) || !allowed.get(owner)?.has(path) || seen.has(path)) {
        throw new Error(`${sheet.name}第 ${row} 行的图片路径无效、重复或未被所属记录的正文引用。`);
      }

      if (sheet.getCell(row, column + 1).value !== null) {
        throw new Error(`${sheet.name}第 ${row} 行的图片列只能放置嵌入图片。`);
      }

      seen.add(path);
      used.set(owner, seen);
      const matches = drawings.filter(image => {
        return image.range.tl.nativeRow === row - 1 && image.range.tl.nativeCol === column;
      });

      const media = matches.length === 1 ? book.getImage(Number(matches[0].imageId)) : undefined;

      if (!media?.buffer || media.extension !== "png") {
        throw new Error(`${sheet.name}第 ${row} 行缺少嵌入的 PNG 原图。`);
      }

      const bytes = new Uint8Array(media.buffer as unknown as Uint8Array);

      const previous = images.get(path);

      if (previous && !Buffer.from(previous.data).equals(bytes)) {
        throw new Error(`同一路径包含不同图片：${path}`);
      }

      if (!previous) {
        // eslint-disable-next-line no-await-in-loop -- 逐张解码验证，限制同时使用的像素缓冲区。
        await markdownPng.verify(bytes);
        images.set(path, {
          path,
          data: bytes,
          keys: [
            key
          ]
        });
      } else if (!previous.keys.includes(key)) {
        previous.keys.push(key);
      }
    }

    if (rows.length !== drawings.length) {
      throw new Error(`${sheet.name}存在未关联路径的图片，请保留图片路径及对应原图。`);
    }
  }

  return [
    ...images.values()
  ];
}
