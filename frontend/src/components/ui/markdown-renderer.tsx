import React from "react";

interface MarkdownRendererProps {
  content: string;
  className?: string;
}

const escapeHtml = (text: string): string => {
  const map: Record<string, string> = {
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;",
  };
  return text.replace(/[&<>"']/g, (m) => map[m]);
};

const headingTags: Record<number, React.ElementType> = {
  1: "h1",
  2: "h2",
  3: "h3",
  4: "h4",
  5: "h5",
  6: "h6",
};

const getHeadingClass = (level: number): string => {
  if (level === 1) return "font-semibold mt-4 mb-2 text-xl";
  if (level === 2) return "font-semibold mt-4 mb-2 text-lg";
  return "font-semibold mt-4 mb-2 text-base";
};

const parseMarkdown = (content: string): React.ReactNode => {
  const lines = content.split("\n");
  const result: React.ReactNode[] = [];
  let inCodeBlock = false;
  let codeBlockContent = "";
  let codeBlockLang = "";
  let inList = false;
  let listItems: string[] = [];

  const flushCodeBlock = () => {
    if (codeBlockContent) {
      result.push(
        <pre key={`code-${result.length}`} className="bg-muted/50 border border-border rounded-lg p-4 overflow-x-auto mt-2 mb-2">
          <code className={`language-${codeBlockLang} text-sm`}>{escapeHtml(codeBlockContent.trim())}</code>
        </pre>
      );
      codeBlockContent = "";
      codeBlockLang = "";
    }
  };

  const flushList = () => {
    if (listItems.length > 0) {
      result.push(
        <ul key={`list-${result.length}`} className="list-disc list-inside space-y-1 ml-4 mt-2 mb-2">
          {listItems.map((item, i) => (
            <li key={i} className="text-sm">{parseInlineMarkdown(item)}</li>
          ))}
        </ul>
      );
      listItems = [];
    }
  };

  const parseInlineMarkdown = (text: string): React.ReactNode => {
    const parts = text.split(/(\*\*.*?\*\*|__.*?__|\*.*?\*|_.*?_|`.*?`|\[.*?\]\(.*?\))/);
    return parts.map((part, i) => {
      if (part.match(/^\*\*.*?\*\*$|^__.*?__$/)) {
        return <strong key={i}>{part.slice(2, -2)}</strong>;
      }
      if (part.match(/^\*.*?\*$|^_.*?_$/)) {
        return <em key={i}>{part.slice(1, -1)}</em>;
      }
      if (part.match(/^`.*?`$/)) {
        return <code key={i} className="bg-muted px-1.5 py-0.5 rounded text-sm font-mono">{part.slice(1, -1)}</code>;
      }
      const linkMatch = part.match(/^\[(.*?)\]\((.*?)\)$/);
      if (linkMatch) {
        return <a key={i} href={linkMatch[2]} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">{linkMatch[1]}</a>;
      }
      return <span key={i}>{escapeHtml(part)}</span>;
    });
  };

  lines.forEach((line) => {
    if (line.startsWith("```")) {
      if (!inCodeBlock) {
        inCodeBlock = true;
        codeBlockLang = line.slice(3).trim() || "text";
        flushList();
      } else {
        inCodeBlock = false;
        flushCodeBlock();
      }
      return;
    }

    if (inCodeBlock) {
      codeBlockContent += line + "\n";
      return;
    }

    if (line.match(/^#{1,6}\s/)) {
      flushList();
      const level = line.match(/^#+/)?.[0].length || 1;
      const text = line.replace(/^#+\s/, "");
      const Tag = headingTags[level] || "h3";
      result.push(<Tag key={result.length} className={getHeadingClass(level)}>{parseInlineMarkdown(text)}</Tag>);
      return;
    }

    if (line.match(/^[\s]*[-*+]\s/)) {
      inList = true;
      listItems.push(line.replace(/^[\s]*[-*+]\s/, ""));
      return;
    }

    if (line.match(/^[\s]*\d+\.\s/)) {
      inList = true;
      listItems.push(line.replace(/^[\s]*\d+\.\s/, ""));
      return;
    }

    if (inList && !line.match(/^[\s]*[-*+]\s/) && !line.match(/^[\s]*\d+\.\s/) && line.trim() !== "") {
      flushList();
      inList = false;
    }

    if (line.trim() === "") {
      flushList();
      result.push(<br key={result.length} />);
      return;
    }

    if (line.startsWith(">")) {
      flushList();
      result.push(
        <blockquote key={result.length} className="border-l-4 border-primary/50 pl-4 italic text-muted-foreground my-2">
          {parseInlineMarkdown(line.slice(1).trim())}
        </blockquote>
      );
      return;
    }

    if (line.startsWith("---") || line.startsWith("***")) {
      flushList();
      result.push(<hr key={result.length} className="my-4 border-border" />);
      return;
    }

    flushList();
    result.push(<p key={result.length} className="text-sm leading-relaxed">{parseInlineMarkdown(line)}</p>);
  });

  flushCodeBlock();
  flushList();

  return <div className="prose prose-invert max-w-none">{result}</div>;
};

export function MarkdownRenderer({ content, className }: MarkdownRendererProps) {
  return <div className={className}>{parseMarkdown(content)}</div>;
}
