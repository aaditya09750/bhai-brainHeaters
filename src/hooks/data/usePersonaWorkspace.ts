"use client";

import { useCallback, useEffect, useState } from "react";
import type { ActionCardPayload } from "@/types/agent";
import type { ConversationSummaryDto } from "@/types/api";
import type { StudentSnapshotPayload, StudentSummary } from "@/types/student";

export function usePersonaWorkspace(
  initialPersonas: StudentSummary[],
  initialSnapshot: StudentSnapshotPayload,
  initialConversations: ConversationSummaryDto[]
) {
  const [personas, setPersonas] = useState<StudentSummary[]>(initialPersonas);
  const [snapshot, setSnapshot] = useState<StudentSnapshotPayload>(initialSnapshot);
  const [selectedSubject, setSelectedSubject] = useState<string>(
    initialSnapshot.subjects[0]?.name ?? "Operating Systems"
  );
  const [switchingPersona, setSwitchingPersona] = useState(false);
  const [conversations, setConversations] =
    useState<ConversationSummaryDto[]>(initialConversations);

  const loadConversations = useCallback(async (studentId: string) => {
    try {
      const res = await fetch(`/api/conversations?studentId=${encodeURIComponent(studentId)}`);
      if (!res.ok) return;
      const data = (await res.json()) as { conversations: ConversationSummaryDto[] };
      setConversations(data.conversations);
    } catch {
      // Non-blocking background sync
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetch(`/api/conversations?studentId=${encodeURIComponent(snapshot.student.id)}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { conversations: ConversationSummaryDto[] } | null) => {
        if (active && data) {
          setConversations(data.conversations);
        }
      })
      .catch(() => {
        // Non-blocking sync
      });
    return () => {
      active = false;
    };
  }, [snapshot.student.id]);

  const refreshSnapshot = useCallback(async (studentSlug: string) => {
    const res = await fetch(`/api/personas?student=${encodeURIComponent(studentSlug)}`);
    if (!res.ok) return;
    const data = (await res.json()) as { activeSnapshot: StudentSnapshotPayload };
    setSnapshot(data.activeSnapshot);
  }, []);

  const switchPersona = useCallback(
    async (slug: string, onResetChat: () => void) => {
      if (switchingPersona) return;
      setSwitchingPersona(true);
      try {
        const res = await fetch(`/api/personas?student=${encodeURIComponent(slug)}`);
        if (!res.ok) return;
        const data = (await res.json()) as {
          personas: StudentSummary[];
          activeSnapshot: StudentSnapshotPayload;
        };
        setPersonas(data.personas);
        setSnapshot(data.activeSnapshot);
        setSelectedSubject(data.activeSnapshot.subjects[0]?.name ?? "");
        onResetChat();
        await loadConversations(data.activeSnapshot.student.id);
      } finally {
        setSwitchingPersona(false);
      }
    },
    [switchingPersona, loadConversations]
  );

  const executeAction = useCallback(
    async (
      actionType:
        | ActionCardPayload["type"]
        | "COMPLETE_TASK"
        | "REOPEN_TASK"
        | "RESCHEDULE_TASK"
        | "CANCEL_TASK"
        | "UNDO_TASK",
      payload: Record<string, unknown>
    ) => {
      const res = await fetch("/api/actions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          studentId: snapshot.student.id,
          actionType,
          payload,
        }),
      });

      const data = (await res.json()) as {
        ok: boolean;
        message?: string;
        error?: string;
        redirectUrl?: string;
        deduplicated?: boolean;
        snapshot?: StudentSnapshotPayload;
      };

      if (!res.ok || !data.ok) {
        throw new Error(data.error ?? data.message ?? "Action failed");
      }

      if (data.snapshot) {
        setSnapshot(data.snapshot);
      } else {
        await refreshSnapshot(snapshot.student.slug);
      }

      return {
        ok: true,
        message: data.message ?? "Action completed",
        redirectUrl: data.redirectUrl,
        deduplicated: data.deduplicated,
      };
    },
    [snapshot.student.id, snapshot.student.slug, refreshSnapshot]
  );

  const renameConversation = useCallback(
    async (conversationId: string, title: string) => {
      const res = await fetch(`/api/conversations/${encodeURIComponent(conversationId)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ studentId: snapshot.student.id, title }),
      });
      if (res.ok) {
        await loadConversations(snapshot.student.id);
      }
    },
    [snapshot.student.id, loadConversations]
  );

  return {
    personas,
    snapshot,
    selectedSubject,
    setSelectedSubject,
    switchingPersona,
    conversations,
    loadConversations,
    refreshSnapshot,
    switchPersona,
    executeAction,
    renameConversation,
  };
}
