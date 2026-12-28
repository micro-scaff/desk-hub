import ExcelJS from "exceljs";

import type {
  TTransferKey
} from "@/shared/contracts/transfer";

import type ISnapshot from "../ISnapshot";
import type ITransferImage from "../ITransferImage";
import projectSettings from "../export/projectSettings";
import projectPets from "../export/projectPets";
import writeImages from "./writeImages";
import type IImagePlacement from "./IImagePlacement";
import checkArchive from "./checkArchive";
import configRows from "./configRows";
import format from "./format";
import writeTable from "./writeTable";

/**
 * 将支持的配置和养成数据写入五个工作表，空宠物档案仅保留表头，不创建宠物。
 * @param snapshot 已保存的数据快照。
 * @param images 正文引用的本地 PNG 原图。
 * @returns 可直接保存或用作自动备份的 XLSX 二进制内容。
 */
export default async function encodeExcel(snapshot: ISnapshot, images: ITransferImage[] = []): Promise<Uint8Array> {
  const book = new ExcelJS.Workbook();

  book.creator = "DeskHub";
  const placements: IImagePlacement[] = [];

  const available = new Map<TTransferKey, Set<string>>();

  for (const image of images) {
    for (const key of image.keys) {
      const paths = available.get(key) ?? new Set<string>();

      paths.add(image.path);
      available.set(key, paths);
    }
  }

  for (const key of Object.keys(format.sheets) as TTransferKey[]) {
    const value = key === "settings" ? projectSettings(snapshot.settings) : (key === "pets" ? projectPets(snapshot.pets) : snapshot[key]);

    const records = key === "settings" || key === "pets" ? (value === null ? [] : configRows.encode(value)) : value;

    placements.push(...writeTable(book, key, records as object[], available.get(key)));
  }

  writeImages(book, images, placements);

  const data = new Uint8Array(await book.xlsx.writeBuffer());

  checkArchive(data);

  return data;
}
