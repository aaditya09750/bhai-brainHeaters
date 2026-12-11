"use client";

import { useState } from "react";
import type { AgentTraceRecord } from "@/types/trace";

export function useTraceDrawer() {
  const [traceDrawerOpen, setTraceDrawerOpen] = useState(false);
  const [convDrawerOpen, setConvDrawerOpen] = useState(false);
  const [mobileTab, setMobileTab] = useState<"chat" | "snapshot">("chat");

  const openTraceForId = (
    traceId: string | undefined,
    tracesById: Record<string, AgentTraceRecord>,
    activeTrace: AgentTraceRecord | null,
    setActiveTrace: (t: AgentTraceRecord) => void
  ) => {
    if (traceId && tracesById[traceId]) {
      setActiveTrace(tracesById[traceId]!);
      setTraceDrawerOpen(true);
    } else if (activeTrace) {
      setTraceDrawerOpen(true);
    }
  };

  return {
    traceDrawerOpen,
    setTraceDrawerOpen,
    convDrawerOpen,
    setConvDrawerOpen,
    mobileTab,
    setMobileTab,
    openTraceForId,
  };
}
