import type ExcelJS from "exceljs";

import type ITransferImage from "../ITransferImage";
import format from "./format";
import type IImagePlacement from "./IImagePlacement";

/**
 * 将每张原图锚定在所属行的“图片”列内，相同资源只保存一份媒体文件。
 * @param book 目标工作簿。
 * @param images 已去重的本地原图。
 * @param placements 数据行及图片续行的精确位置。
 * @returns {void} 无返回值。
 */
export default function writeImages(book: ExcelJS.Workbook, images: ITransferImage[], placements: IImagePlacement[]): void {
  const resources = new Map(images.map(image => {
    return [
      image.path,
      image
    ];
  }));

  const media = new Map<string, number>();

  for (const placement of placements) {
    const image = resources.get(placement.path);

    const schema = format.sheets[placement.key];

    const sheet = book.getWorksheet(schema.name);

    if (!sheet || !image) {
      throw new Error("图片所属记录或原图缺失。");
    }

    let id = media.get(placement.path);

    if (id === undefined) {
      id = book.addImage({
        extension: "png",
        buffer: Buffer.from(image.data) as unknown as ExcelJS.Buffer
      });
      media.set(placement.path, id);
    }

    const view = new DataView(image.data.buffer, image.data.byteOffset, image.data.byteLength);

    const width = view.getUint32(16);

    const height = view.getUint32(20);

    const scale = Math.min(180 / width, 120 / height);

    sheet.addImage(id, {
      tl: {
        col: schema.fields.length + 3 + 0.04,
        row: placement.row - 1 + 0.06
      },
      ext: {
        width: width * scale,
        height: height * scale
      },
      editAs: "oneCell"
    });
  }
}
