/** 收集迁移正文引用的本地图片，防止不支持的资源在迁移时静默丢失。 */
import {
  Lexer,
  walkTokens
} from "marked";

import isMarkdownImage from "@/shared/markdown/utils/isMarkdownImage";

/**
 * 从真实 Markdown 图片节点提取本地路径，支持引用式图片，排除代码块及普通链接。
 * @param text Markdown 原文。
 * @returns 去重后的资源路径。
 */
export default function markdownPaths(text = ""): string[] {
  if (!text.includes("!")) {
    return [];
  }

  const paths = new Set<string>();

  walkTokens(Lexer.lex(text, {
    gfm: true,
    breaks: true
  }), token => {
    if (token.type !== "image") {
      return;
    }

    // 只识别应用生成的时间戳地址，用户自行填写的其他相对路径保留原文。
    if ((/^imges\/\d{14}\.png$/u).test(token.href)) {
      throw new Error("正文中存在不支持的图片路径，请重新插入图片后再迁移。");
    }

    if (isMarkdownImage(token.href)) {
      paths.add(token.href);
    }
  });

  return [
    ...paths
  ];
}
