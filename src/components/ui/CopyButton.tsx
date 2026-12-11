"use client";

import { useEffect, useState } from "react";
import { Check, Copy } from "lucide-react";
import { cn } from "@/lib/utils/cn";

interface CopyButtonProps {
  text: string;
  label?: string;
  copiedLabel?: string;
  className?: string;
}

/** Accessible clipboard copy button with transient visual confirmation. */
export function CopyButton({
  text,
  label = "Copy Markdown",
  copiedLabel = "Copied",
  className,
}: CopyButtonProps) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(() => setCopied(false), 1800);
    return () => window.clearTimeout(timer);
  }, [copied]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
    } catch {
      // Fallback for restricted clipboard contexts
      const textarea = document.createElement("textarea");
      textarea.value = text;
      textarea.style.position = "fixed";
      textarea.style.opacity = "0";
      document.body.appendChild(textarea);
      textarea.select();
      try {
        document.execCommand("copy");
        setCopied(true);
      } finally {
        document.body.removeChild(textarea);
      }
    }
  };

  return (
    <button
      type="button"
      onClick={handleCopy}
      aria-live="polite"
      className={cn(
        "inline-flex h-8 items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 text-[11px] font-medium transition-colors sm:h-9 sm:px-3.5 sm:text-[12px]",
        copied
          ? "border-up/40 bg-up/10 text-up"
          : "border-white/[0.08] bg-panel text-soft hover:border-white/[0.18] hover:text-white",
        className
      )}
    >
      {copied ? (
        <Check className="h-3.5 w-3.5 shrink-0" strokeWidth={2} />
      ) : (
        <Copy className="h-3.5 w-3.5 shrink-0" strokeWidth={1.8} />
      )}
      <span>{copied ? copiedLabel : label}</span>
    </button>
  );
}
