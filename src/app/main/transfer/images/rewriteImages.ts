/** 重写导入时因文件重名而调整的 Markdown 图片地址。 */
import type IImportSnapshot from "../IImportSnapshot";
import markdownPaths from "./markdownPaths";

// Markdown 可转义斜杠和句点，提取资源时解析器会还原这两个字符。
const destination = /(\][(:]\s*<?)(images\\?\/\d{14}\\?\.png)/gu;

/**
 * 为同一正文的不同候选地址生成可由 Markdown 解析器识别的标记。
 * @param offset 候选地址在正文中的位置。
 * @returns 用于判断该位置是否为图片的临时地址。
 */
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

  /**
   * 只替换图片文件名的时间戳，保留原文转义、链接和代码块。
   * @param text 含图片或链接的 Markdown 正文。
   * @returns 按冲突处理结果同步过图片地址的正文。
   */
  const replace = (text: string): string => {

    // 给候选地址临时标记原文位置，由相同的 Markdown 解析器区分图片、链接和代码。
    const marked = text.replaceAll(destination, (_match, prefix: string, _path, offset: number) => {
      return prefix + marker(offset);
    });

    const images = new Set(markdownPaths(marked));

    return text.replaceAll(destination, (match, _prefix, path: string, offset: number) => {
      const next = paths.get(path.replaceAll("\\", ""));

      if (!next || !images.has(marker(offset))) {
        return match;
      }

      return match.replace(/\d{14}/u, () => {
        return next.slice("images/".length, -".png".length);
      });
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
