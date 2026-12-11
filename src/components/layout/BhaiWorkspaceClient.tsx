"use client";

import { LayoutPanelLeft, MessageSquare } from "lucide-react";
import { StudyAnalyticsCard } from "@/components/analytics/StudyAnalyticsCard";
import { AutopilotBanner } from "@/components/autopilot/AutopilotBanner";
import { ChatWorkspace } from "@/components/chat/ChatWorkspace";
import { ConversationDrawer } from "@/components/layout/ConversationDrawer";
import { TopBar } from "@/components/layout/TopBar";
import { SnapshotPanel } from "@/components/snapshot/SnapshotPanel";
import { MyStudyPlan } from "@/components/study-plan/MyStudyPlan";
import { DeveloperTraceDrawer } from "@/components/trace/DeveloperTraceDrawer";
import { useBhaiChat } from "@/hooks/data/useBhaiChat";
import { usePersonaWorkspace } from "@/hooks/data/usePersonaWorkspace";
import { useTraceDrawer } from "@/hooks/ui/useTraceDrawer";
import { cn } from "@/lib/utils/cn";
import type { ActionCardPayload } from "@/types/agent";
import type { ConversationSummaryDto } from "@/types/api";
import type { StudentSnapshotPayload, StudentSummary } from "@/types/student";

interface BhaiWorkspaceClientProps {
  initialPersonas: StudentSummary[];
  initialSnapshot: StudentSnapshotPayload;
  initialConversations: ConversationSummaryDto[];
  initialAiMode: "mock" | "live";
  showDevControls: boolean;
}

export function BhaiWorkspaceClient({
  initialPersonas,
  initialSnapshot,
  initialConversations,
  initialAiMode,
  showDevControls,
}: BhaiWorkspaceClientProps) {
  const {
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
  } = usePersonaWorkspace(initialPersonas, initialSnapshot, initialConversations);

  const {
    activeConversationId,
    messages,
    tracesById,
    activeTrace,
    setActiveTrace,
    isStreaming,
    simulateFallback,
    setSimulateFallback,
    aiModeLabel,
    resetChat,
    loadConversationMessages,
    sendMessage,
  } = useBhaiChat({
    studentId: snapshot.student.id,
    studentSlug: snapshot.student.slug,
    selectedSubject,
    initialAiMode,
    onRefreshSnapshot: refreshSnapshot,
    onLoadConversations: loadConversations,
  });

  const {
    traceDrawerOpen,
    setTraceDrawerOpen,
    convDrawerOpen,
    setConvDrawerOpen,
    mobileTab,
    setMobileTab,
    openTraceForId,
  } = useTraceDrawer();

  const handleExecuteCard = async (card: ActionCardPayload) => {
    const payload: Record<string, unknown> = { ...card.metadata };
    if (card.type === "SCHEDULE_REVISION") {
      payload.title = card.title;
      payload.description = card.subtitle;
    } else if (card.type === "ASK_UZI_RULE") {
      payload.question = card.metadata.ruleQuestion ?? card.title;
    }
    return executeAction(card.type, payload);
  };

  return (
    <div className="safe-shell flex min-h-dvh w-full flex-col bg-ink text-white">
      <div className="mx-auto flex w-full max-w-[1920px] flex-1 flex-col">
        <TopBar
          personas={personas}
          activeStudent={snapshot.student}
          onSelectPersona={(slug) => {
            if (!isStreaming) void switchPersona(slug, resetChat);
          }}
          switchingPersona={switchingPersona}
          aiModeLabel={aiModeLabel}
          simulateFallback={simulateFallback}
          onToggleSimulateFallback={() => setSimulateFallback((v) => !v)}
          showDevControls={showDevControls}
          onOpenTraceDrawer={() => setTraceDrawerOpen(true)}
          hasLatestTrace={activeTrace !== null}
          onNewConversation={resetChat}
          conversationCount={conversations.length}
          onToggleConversations={() => setConvDrawerOpen(true)}
        />

        <div className="mt-4 grid grid-cols-2 gap-2 rounded-full border border-line bg-panel p-1 lg:hidden">
          <button
            type="button"
            onClick={() => setMobileTab("chat")}
            className={cn(
              "flex h-9 items-center justify-center gap-2 rounded-full text-[12px] font-medium transition-colors",
              mobileTab === "chat" ? "bg-[#0d0d0d] text-white" : "text-muted"
            )}
          >
            <MessageSquare className="h-3.5 w-3.5 text-accent" />
            <span>Chat with Bhai</span>
          </button>
          <button
            type="button"
            onClick={() => setMobileTab("snapshot")}
            className={cn(
              "flex h-9 items-center justify-center gap-2 rounded-full text-[12px] font-medium transition-colors",
              mobileTab === "snapshot" ? "bg-[#0d0d0d] text-white" : "text-muted"
            )}
          >
            <LayoutPanelLeft className="h-3.5 w-3.5 text-lime" />
            <span>Snapshot &amp; My Plan</span>
          </button>
        </div>

        <main className="mt-4 grid flex-1 grid-cols-1 gap-4 lg:mt-5 lg:grid-cols-12 lg:gap-5">
          <div
            className={cn(
              "lg:col-span-7 lg:flex lg:flex-col",
              mobileTab === "chat" ? "flex flex-col" : "hidden lg:flex"
            )}
          >
            <ChatWorkspace
              student={snapshot.student}
              subjects={snapshot.subjects}
              selectedSubjectName={selectedSubject}
              onSelectSubjectName={setSelectedSubject}
              messages={messages}
              isStreaming={isStreaming}
              onSendMessage={(q) => void sendMessage(q)}
              onRetryLast={() => {
                const lastUser = [...messages].reverse().find((m) => m.role === "USER");
                if (lastUser) void sendMessage(lastUser.content);
              }}
              onExecuteCard={handleExecuteCard}
              onInspectTrace={(traceId) =>
                openTraceForId(traceId, tracesById, activeTrace, setActiveTrace)
              }
              showDevControls={showDevControls}
            />
          </div>

          <div
            className={cn(
              "space-y-4 lg:col-span-5",
              mobileTab === "snapshot" ? "block" : "hidden lg:block"
            )}
          >
            <AutopilotBanner
              interventions={snapshot.autopilot}
              onApproveAction={(type, payload) => executeAction(type, payload)}
            />
            <SnapshotPanel snapshot={snapshot} />
            <MyStudyPlan
              studyPlan={snapshot.studyPlan}
              onMutateTask={async (taskId, actionType, scheduledAt) => {
                await executeAction(actionType, { taskId, scheduledAt });
              }}
            />
            <StudyAnalyticsCard
              dailyMinutes={snapshot.analytics.dailyMinutes}
              weeklyMinutes={snapshot.analytics.weeklyStudyMinutes}
              weeklyTargetMinutes={snapshot.analytics.weeklyTargetMinutes}
            />
          </div>
        </main>
      </div>

      <ConversationDrawer
        open={convDrawerOpen}
        conversations={conversations}
        activeConversationId={activeConversationId}
        onSelect={(convId) => void loadConversationMessages(snapshot.student.id, convId)}
        onRename={renameConversation}
        onClose={() => setConvDrawerOpen(false)}
      />

      <DeveloperTraceDrawer
        open={traceDrawerOpen}
        trace={activeTrace}
        onClose={() => setTraceDrawerOpen(false)}
      />
    </div>
  );
}
