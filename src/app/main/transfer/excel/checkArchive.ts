import {
  unzipSync
} from "fflate";

/**
 * 在读取工作簿前检查 ZIP 目录，不设置文件体积或条目数量上限。
 * @param data 原始 XLSX 文件。
 * @returns {void} 无返回值。
 */
export default function checkArchive(data: Uint8Array): void {
  let count = 0;

  unzipSync(data, {
    filter: () => {
      count++;

      return false;
    }
  });

  if (!count) {
    throw new Error("文件不是有效的 Excel 工作簿。");
  }
}
