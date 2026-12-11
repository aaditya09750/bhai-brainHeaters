"use client";

import type { ReactNode } from "react";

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
          className="rounded-md border border-line bg-[#111111] px-1.5 py-0.5 font-mono text-[11px] text-lime"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    return part;
  });
}

export function MarkdownContent({ content }: { content: string }) {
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
          className="scroll-thin my-2 overflow-x-auto rounded-xl border border-line bg-[#0f0f0f] p-3 font-mono text-[12px] text-soft"
        >
          <code>{codeLines.join("\n")}</code>
        </pre>
      );
      i++;
      continue;
    }

    if (line.startsWith("# ")) {
      blocks.push(
        <h3 key={`h1-${i}`} className="mt-2 text-[15px] font-semibold text-white first:mt-0">
          {renderInline(line.slice(2))}
        </h3>
      );
      i++;
      continue;
    }

    if (line.startsWith("## ") || line.startsWith("### ")) {
      const clean = line.replace(/^#{2,3}\s+/, "");
      blocks.push(
        <h4 key={`h2-${i}`} className="mt-2.5 text-[13px] font-semibold text-white first:mt-0">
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
          className="my-2 rounded-r-xl border-l-2 border-accent bg-accent/[0.06] px-3 py-2 text-[12px] text-soft"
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
          className={
            ordered
              ? "my-1.5 list-decimal space-y-1 pl-5 text-[13px] leading-relaxed text-soft"
              : "my-1.5 list-disc space-y-1 pl-5 text-[13px] leading-relaxed text-soft"
          }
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
      <p key={`p-${i}`} className="text-[13px] leading-relaxed text-soft">
        {renderInline(line)}
      </p>
    );
    i++;
  }

  return <div className="space-y-1.5">{blocks}</div>;
}
