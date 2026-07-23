"use client";

import { marked } from "marked";

export function MarkdownPreview({ markdown }: { markdown: string }) {
  const tokens = marked.lexer(markdown);

  return (
    <div className="markdown-preview" aria-label="Parsed note preview">
      {tokens.map((token, tokenIndex) => {
        const key = `${token.type}-${tokenIndex}`;
        if (token.type === "space") return null;
        if (token.type === "heading") {
          const Heading = `h${Math.min(token.depth + 2, 6)}` as "h3" | "h4" | "h5" | "h6";
          return <Heading key={key}>{token.text}</Heading>;
        }
        if (token.type === "paragraph") {
          return <p key={key}>{token.text}</p>;
        }
        if (token.type === "list") {
          const List = token.ordered ? "ol" : "ul";
          return (
            <List key={key}>
              {(token.items as Array<{ text: string }>).map((item, itemIndex) => (
                <li key={`${key}-${itemIndex}`}>{item.text}</li>
              ))}
            </List>
          );
        }
        if (token.type === "blockquote") {
          return <blockquote key={key}>{token.text}</blockquote>;
        }
        if (token.type === "code") {
          return (
            <pre key={key}>
              <code>{token.text}</code>
            </pre>
          );
        }
        return token.raw.trim() ? <p key={key}>{token.raw.trim()}</p> : null;
      })}
    </div>
  );
}
