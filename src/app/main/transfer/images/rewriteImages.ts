import type IImportSnapshot from "../IImportSnapshot";

/**
 * 将已处理重名的资源路径同步到 Markdown 正文，保留其他文本及换行。
 * @param file 迁移文件数据。
 * @param paths 原资源路径到目标路径的映射。
 * @returns 更新图片引用后的独立列表数据。
 */
export default function rewriteImages(file: IImportSnapshot, paths: Map<string, string>): IImportSnapshot {
  const replace = (text: string): string => {
    return text.replaceAll(/(?:images|imges)\/\d{14}\.png/gu, path => {
      return paths.get(path) ?? path;
    });
  };

  return {
    ...file,
    ...(file.tasks && {
      tasks: file.tasks.map(item => {
        return item.description === undefined ? item : {
          ...item,
          description: replace(item.description)
        };
      })
    }),
    ...(file.calendar && {
      calendar: file.calendar.map(item => {
        return item.subtitle === undefined ? item : {
          ...item,
          subtitle: replace(item.subtitle)
        };
      })
    }),
    ...(file.notes && {
      notes: file.notes.map(item => {
        return {
          ...item,
          text: replace(item.text)
        };
      })
    })
  };
}
