import type {
  ReactNode
} from "react";

import {
  Lexer
} from "marked";
import type {
  MarkedToken,
  Token
} from "marked";

import MarkdownTable from "./MarkdownTable";
import MarkdownImage from "./MarkdownImage";
import MarkdownLink from "./MarkdownLink";

function nodes(tokens: Token[]): ReactNode {
  return tokens.map((item, index) => {
    return render(item as MarkedToken, index);
  });
}

function render(token: MarkedToken, key: number): ReactNode {
  switch (token.type) {
    case "def":
    case "space": {
      return null;
    }
    case "heading": {
      const Heading = `h${token.depth}` as "h1" | "h2" | "h3" | "h4" | "h5" | "h6";

      return (
        <Heading key={key}>
          {nodes(token.tokens)}
        </Heading>
      );
    }
    case "paragraph": {
      return (
        <p key={key}>
          {nodes(token.tokens)}
        </p>
      );
    }
    case "hr": {
      return <hr key={key} />;
    }
    case "br": {
      return <br key={key} />;
    }
    case "blockquote": {
      return (
        <blockquote key={key}>
          {nodes(token.tokens)}
        </blockquote>
      );
    }
    case "code": {
      return (
        <pre key={key}>
          <code>
            {token.text}
          </code>
        </pre>
      );
    }
    case "codespan": {
      return (
        <code key={key}>
          {token.text}
        </code>
      );
    }
    case "strong": {
      return (
        <strong key={key}>
          {nodes(token.tokens)}
        </strong>
      );
    }
    case "em": {
      return (
        <em key={key}>
          {nodes(token.tokens)}
        </em>
      );
    }
    case "del": {
      return (
        <del key={key}>
          {nodes(token.tokens)}
        </del>
      );
    }
    case "image": {
      return (
        <MarkdownImage
          key={`${key}-${token.href}`}
          path={token.href}
          alt={token.text} />
      );
    }
    case "link": {
      return (
        <MarkdownLink
          key={`${key}-${token.href}`}
          href={token.href}>
          {nodes(token.tokens)}
        </MarkdownLink>
      );
    }
    case "list": {
      const List = token.ordered ? "ol" : "ul";

      return (
        <List
          key={key}
          start={token.start === "" ? undefined : token.start}>
          {nodes(token.items)}
        </List>
      );
    }
    case "list_item": {
      return (
        <li
          key={key}
          data-task={token.task}>
          {token.task && (
            <input
              type="checkbox"
              disabled
              checked={token.checked ?? false} />
          )}

          {nodes(token.tokens)}
        </li>
      );
    }
    case "table": {
      return (
        <MarkdownTable
          key={key}
          table={token}
          render={nodes} />
      );
    }
    case "text": {
      return token.tokens ? nodes(token.tokens) : token.text;
    }
    default: {
      return token.text;
    }
  }
}

/**
 * 将 Markdown 词法节点映射为支持的 React 元素，未知标签保留为普通文本。
 * @param text 待预览的 Markdown 原文。
 * @returns 预览节点，解析异常时返回包含原文的预格式化文本。
 */
export default function renderMarkdown(text: string): ReactNode {
  try {
    return nodes(Lexer.lex(text, {
      gfm: true,
      breaks: true
    }));
  } catch {
    return (
      <pre>
        {text}
      </pre>
    );
  }
}
