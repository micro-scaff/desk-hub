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
  const paths = new Set<string>();

  walkTokens(Lexer.lex(text, {
    gfm: true,
    breaks: true
  }), token => {
    if (token.type === "image" && isMarkdownImage(token.href)) {
      paths.add(token.href);
    }
  });

  return [
    ...paths
  ];
}
