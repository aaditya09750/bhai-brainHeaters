"use client";

import { useState } from "react";
import { Check, MessageSquare, Pencil } from "lucide-react";
import { DrawerShell } from "@/components/ui";
import { cn } from "@/lib/utils/cn";
import type { ConversationSummaryDto } from "@/types/api";

interface ConversationDrawerProps {
  open: boolean;
  conversations: ConversationSummaryDto[];
  activeConversationId: string | null;
  onSelect: (conversationId: string) => void;
  onRename: (conversationId: string, newTitle: string) => Promise<void>;
  onClose: () => void;
}

export function ConversationDrawer({
  open,
  conversations,
  activeConversationId,
  onSelect,
  onRename,
  onClose,
}: ConversationDrawerProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftTitle, setDraftTitle] = useState("");

  return (
    <DrawerShell
      open={open}
      onClose={onClose}
      eyebrow="Study Sessions"
      title="Saved Conversations"
      side="left"
      maxWidthClass="sm:max-w-sm"
    >
      <div className="space-y-2">
        {conversations.length === 0 ? (
          <p className="py-8 text-center text-[12px] text-muted">
            No previous conversations for this student yet.
          </p>
        ) : (
          conversations.map((conv) => {
            const isActive = conv.id === activeConversationId;
            const isEditing = editingId === conv.id;
            return (
              <div
                key={conv.id}
                className={cn(
                  "rounded-2xl border p-3 transition-colors",
                  isActive
                    ? "border-accent/45 bg-accent/[0.08]"
                    : "border-white/[0.06] bg-panel hover:border-white/[0.14]"
                )}
              >
                {isEditing ? (
                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      if (!draftTitle.trim()) return;
                      await onRename(conv.id, draftTitle.trim());
                      setEditingId(null);
                    }}
                    className="flex items-center gap-1.5"
                  >
                    <input
                      value={draftTitle}
                      onChange={(e) => setDraftTitle(e.target.value)}
                      className="h-8 min-w-0 flex-1 rounded-lg border border-white/[0.08] bg-[#0f0f0f] px-2 text-[12px] text-white outline-none focus:border-accent"
                      autoFocus
                    />
                    <button
                      type="submit"
                      className="grid h-8 w-8 place-items-center rounded-lg bg-accent text-[#171717]"
                    >
                      <Check className="h-3.5 w-3.5" />
                    </button>
                  </form>
                ) : (
                  <div className="flex items-start justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        onSelect(conv.id);
                        onClose();
                      }}
                      className="flex min-w-0 flex-1 items-start gap-2.5 text-left"
                    >
                      <MessageSquare className="mt-0.5 h-3.5 w-3.5 shrink-0 text-accent" />
                      <div className="min-w-0">
                        <p className="truncate text-[12px] font-medium text-white">{conv.title}</p>
                        <p className="mt-0.5 text-[10px] text-muted">
                          {conv.messageCount} messages
                        </p>
                      </div>
                    </button>

                    <button
                      type="button"
                      aria-label={`Rename ${conv.title}`}
                      onClick={() => {
                        setEditingId(conv.id);
                        setDraftTitle(conv.title);
                      }}
                      className="grid h-7 w-7 shrink-0 place-items-center rounded-full text-muted hover:bg-white/[0.05] hover:text-white"
                    >
                      <Pencil className="h-3 w-3" />
                    </button>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </DrawerShell>
  );
}
