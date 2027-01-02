/** 解析并校验当前版本的 Excel 迁移工作簿。 */
import ExcelJS from "exceljs";

import {
  parseHome
} from "@/modules/pets/domain";
import type {
  TTransferKey
} from "@/shared/contracts/transfer";

import type IImportSnapshot from "../IImportSnapshot";
import validateSettings from "../validateSettings";
import checkArchive from "./checkArchive";
import configRows from "./configRows";
import format from "./format";
import readTable from "./readTable";
import readImages from "./readImages";
import type TRecordRows from "./TRecordRows";
import validateRecord from "./validateRecord";

/**
 * 读取 Excel 并校验所有已提供的工作表；缺少的类别不参与导入。
 * @param data XLSX 二进制内容。
 * @returns 通过业务校验的迁移数据。
 */
export default async function decodeExcel(data: Uint8Array): Promise<IImportSnapshot> {
  checkArchive(data);
  const book = new ExcelJS.Workbook();

  await book.xlsx.load(Buffer.from(data) as unknown as ExcelJS.Buffer);

  const result: Record<string, unknown> = {};

  const owners = new Map<TTransferKey, TRecordRows>();

  for (const sheet of book.worksheets) {
    const key = (Object.keys(format.sheets) as TTransferKey[]).find(candidate => {
      return format.sheets[candidate].name === sheet.name;
    });

    if (!key || Object.hasOwn(result, key)) {
      throw new Error(`不支持或重复的工作表：${sheet.name}`);
    }

    const rows: TRecordRows = new Map();

    const records = readTable(sheet, key, validateRecord(key), rows);

    owners.set(key, rows);

    try {
      if (key === "settings") {
        result.settings = validateSettings(configRows.decode(records));
      } else if (key === "pets") {
        const home = records.length > 0 ? configRows.decode(records) : undefined;

        if (home !== undefined && (!home || typeof home !== "object" || Array.isArray(home))) {
          throw new Error("宠物档案必须是对象，无档案时请保留空工作表。");
        }

        result.pets = home === undefined ? null : parseHome(home, 0);
      } else {
        result[key] = records;
      }
    } catch (error) {
      throw new Error(`${sheet.name}：${error instanceof Error ? error.message : "数据格式无效"}`, {
        cause: error
      });
    }
  }

  if (Object.keys(result).length === 0) {
    throw new Error("Excel 缺少可导入的工作表。");
  }

  const images = await readImages(book, owners);

  return images.length > 0 ? {
    ...result,
    images
  } as IImportSnapshot : result as IImportSnapshot;
}
