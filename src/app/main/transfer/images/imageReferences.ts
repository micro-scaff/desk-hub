import type IImportSnapshot from "../IImportSnapshot";
import type ITransferImage from "../ITransferImage";
import markdownPaths from "./markdownPaths";

/**
 * 汇总三类正文实际引用的本地图片，资源只打包一次并记录所属类别。
 * @param data 待迁移的列表数据。
 * @returns 路径到类别的映射。
 */
export default function imageReferences(data: IImportSnapshot): Map<string, ITransferImage["keys"]> {
  const paths = new Map<string, ITransferImage["keys"]>();

  for (const key of [
    "tasks",
    "calendar",
    "notes"
  ] as const) {
    const texts = key === "tasks" ? data.tasks?.map(item => {
      return item.description;
    })
      : (key === "calendar" ? data.calendar?.map(item => {
        return item.subtitle;
      }) : data.notes?.map(item => {
        return item.text;
      }));

    const lines = texts ?? [];

    for (const text of lines) {
      for (const path of markdownPaths(text)) {
        const keys = paths.get(path) ?? [];

        if (!keys.includes(key)) {
          keys.push(key);
        }

        paths.set(path, keys);
      }
    }
  }

  return paths;
}
