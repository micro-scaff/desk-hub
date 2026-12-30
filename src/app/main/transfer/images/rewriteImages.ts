import type IImportSnapshot from "../IImportSnapshot";
import markdownPaths from "./markdownPaths";

const destination = /(\][(:]\s*<?)((?:images|imges)\/\d{14}\.png)/gu;

function marker(offset: number): string {
  return `images/${String(offset).padStart(14, "0")}.png`;
}

/**
 * 将已处理重名的资源路径同步到 Markdown 正文，保留其他文本及换行。
 * @param file 迁移文件数据。
 * @param paths 原资源路径到目标路径的映射。
 * @returns 更新图片引用后的独立列表数据。
 */
export default function rewriteImages(file: IImportSnapshot, paths: Map<string, string>): IImportSnapshot {
  if ([
    ...paths
  ].every(([
    path,
    next
  ]) => {
    return path === next;
  })) {
    return file;
  }

  const replace = (text: string): string => {

    // 给候选地址临时标记原文位置，由相同的 Markdown 解析器区分图片、链接和代码。
    const marked = text.replaceAll(destination, (_match, prefix: string, _path, offset: number) => {
      return prefix + marker(offset);
    });

    const images = new Set(markdownPaths(marked));

    return text.replaceAll(destination, (match, prefix: string, path: string, offset: number) => {
      return images.has(marker(offset)) ? prefix + (paths.get(path) ?? path) : match;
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
