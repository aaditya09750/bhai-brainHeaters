"use client";

import type { ReactNode } from "react";
import { cn } from "@/lib/utils/cn";

function renderInline(text: string): ReactNode[] {
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return parts.map((part, idx) => {
    if (part.startsWith("**") && part.endsWith("**")) {
      return (
        <strong key={idx} className="font-semibold text-white">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith("`") && part.endsWith("`")) {
      return (
        <code
          key={idx}
          className="rounded-md border border-white/[0.08] bg-[#111111] px-1.5 py-0.5 font-mono text-[11.5px] text-lime"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    return part;
  });
}

/** Lightweight safe Markdown renderer supporting compact chat bubbles and editorial article reading. */
export function MarkdownContent({
  content,
  variant = "compact",
}: {
  content: string;
  variant?: "compact" | "article";
}) {
  const isArticle = variant === "article";
  const lines = content.split(/\r?\n/);
  const blocks: ReactNode[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i] ?? "";

    if (line.startsWith("```")) {
      const codeLines: string[] = [];
      i++;
      while (i < lines.length && !(lines[i] ?? "").startsWith("```")) {
        codeLines.push(lines[i] ?? "");
        i++;
      }
      blocks.push(
        <pre
          key={`code-${i}`}
          className={cn(
            "scroll-thin overflow-x-auto rounded-2xl border border-white/[0.07] bg-[#0e0e0e] font-mono text-soft",
            isArticle ? "my-3 p-4 text-[12.5px] leading-relaxed" : "my-2 p-3 text-[12px]"
          )}
        >
          <code>{codeLines.join("\n")}</code>
        </pre>
      );
      i++;
      continue;
    }

    if (/^(-{3,}|\*{3,})$/.test(line.trim())) {
      blocks.push(<hr key={`hr-${i}`} className="my-4 border-white/[0.07]" />);
      i++;
      continue;
    }

    if (line.startsWith("# ")) {
      blocks.push(
        <h3
          key={`h1-${i}`}
          className={cn(
            "font-semibold tracking-tight text-white first:mt-0",
            isArticle ? "mt-5 text-[18px]" : "mt-2 text-[15px]"
          )}
        >
          {renderInline(line.slice(2))}
        </h3>
      );
      i++;
      continue;
    }

    if (line.startsWith("## ") || line.startsWith("### ")) {
      const clean = line.replace(/^#{2,3}\s+/, "");
      blocks.push(
        <h4
          key={`h2-${i}`}
          className={cn(
            "font-semibold tracking-tight text-white first:mt-0",
            isArticle ? "mt-4 text-[15px]" : "mt-2.5 text-[13px]"
          )}
        >
          {renderInline(clean)}
        </h4>
      );
      i++;
      continue;
    }

    if (line.startsWith("> ")) {
      blocks.push(
        <blockquote
          key={`bq-${i}`}
          className={cn(
            "rounded-r-xl border-l-2 border-accent/70 bg-accent/[0.06] text-soft",
            isArticle
              ? "my-3 px-4 py-2.5 text-[13px] leading-relaxed"
              : "my-2 px-3 py-2 text-[12px]"
          )}
        >
          {renderInline(line.slice(2))}
        </blockquote>
      );
      i++;
      continue;
    }

    if (/^[-*]\s+/.test(line) || /^\d+\.\s+/.test(line)) {
      const listItems: { text: string; ordered: boolean }[] = [];
      const ordered = /^\d+\.\s+/.test(line);
      while (
        i < lines.length &&
        (/^[-*]\s+/.test(lines[i] ?? "") || /^\d+\.\s+/.test(lines[i] ?? ""))
      ) {
        const itemText = (lines[i] ?? "").replace(/^([-*]|\d+\.)\s+/, "");
        listItems.push({ text: itemText, ordered });
        i++;
      }
      const Tag = ordered ? "ol" : "ul";
      blocks.push(
        <Tag
          key={`list-${i}`}
          className={cn(
            ordered ? "list-decimal pl-5" : "list-disc pl-5",
            isArticle
              ? "my-2.5 space-y-1.5 text-[14px] leading-[1.7] text-[#c7c7c7]"
              : "my-1.5 space-y-1 text-[13px] leading-relaxed text-soft"
          )}
        >
          {listItems.map((item, idx) => (
            <li key={idx}>{renderInline(item.text)}</li>
          ))}
        </Tag>
      );
      continue;
    }

    if (!line.trim()) {
      i++;
      continue;
    }

    blocks.push(
      <p
        key={`p-${i}`}
        className={cn(
          isArticle
            ? "text-[14px] leading-[1.7] text-[#c7c7c7]"
            : "text-[13px] leading-relaxed text-soft"
        )}
      >
        {renderInline(line)}
      </p>
    );
    i++;
  }

  return <div className={isArticle ? "space-y-3" : "space-y-1.5"}>{blocks}</div>;
}
