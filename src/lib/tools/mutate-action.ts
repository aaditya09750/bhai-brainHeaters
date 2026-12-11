import { runUziSpecialist } from "@/lib/agent/specialists/uzi";
import { agentReadCache } from "@/lib/cache/ttl-cache";
import { getZonedDayBounds } from "@/lib/constants/timezone";
import { getArtifactByIdForStudent } from "@/lib/database/repositories/artifact.repo";
import { getModuleForStudent } from "@/lib/database/repositories/performance.repo";
import { scheduleRevisionTasks } from "@/lib/database/repositories/plan.repo";
import { getStudentByIdOrSlug } from "@/lib/database/repositories/student.repo";
import {
  MutateActionInputSchema,
  MutateActionOutputSchema,
} from "@/lib/tools/schemas/tool-schemas";

export async function runMutateAction(rawInput: unknown) {
  const input = MutateActionInputSchema.parse(rawInput);
  const { studentId, action } = input;

  const student = await getStudentByIdOrSlug(studentId);
  if (!student) {
    throw new Error(`Student not found for id: ${studentId}`);
  }

  if (action.type === "SCHEDULE_REVISION") {
    const now = new Date();
    const tz = student.timezone;

    const plannedItems =
      action.tasks && action.tasks.length > 0
        ? action.tasks.map((t) => {
            const { dateKey } = getZonedDayBounds(now, t.dayOffset, tz);
            const hh = String(t.hourIst).padStart(2, "0");
            return {
              title: t.title,
              description: t.description,
              scheduledAt: new Date(`${dateKey}T${hh}:00:00.000+05:30`),
              durationMinutes: t.durationMinutes,
              priority: t.priority,
              source: "BHAI_ACTION" as const,
              idempotencyKey: t.idempotencyKey,
            };
          })
        : Array.from({ length: action.sessionsCount }, (_, idx) => {
            const { dateKey } = getZonedDayBounds(now, idx, tz);
            return {
              title:
                action.sessionsCount === 1
                  ? action.title
                  : `${action.title} (Session ${idx + 1}/${action.sessionsCount})`,
              description: action.description,
              scheduledAt: new Date(`${dateKey}T19:00:00.000+05:30`),
              durationMinutes: action.durationMinutes,
              priority: action.priority,
              source: "BHAI_ACTION" as const,
              idempotencyKey: `${action.idempotencyKey}-s${idx + 1}`,
            };
          });

    const result = await scheduleRevisionTasks({
      studentId: student.id,
      subjectId: action.subjectId,
      tasks: plannedItems,
    });

    agentReadCache.invalidateStudent(student.id);

    return MutateActionOutputSchema.parse({
      ok: true,
      actionType: "SCHEDULE_REVISION",
      message: result.deduplicated
        ? "This revision block is already scheduled in your study plan."
        : `Scheduled ${result.insertedCount} revision task(s) into PostgreSQL.`,
      deduplicated: result.deduplicated,
      affectedTaskIds: result.taskIds,
    });
  }

  if (action.type === "OPEN_PLUTO_NOTE" || action.type === "OPEN_KABIR_PACK") {
    const artifact = await getArtifactByIdForStudent(student.id, action.artifactId);
    if (!artifact) {
      throw new Error("Artifact not found or access denied for this student.");
    }

    const expectedAgent = action.type === "OPEN_PLUTO_NOTE" ? "PLUTO" : "KABIR";
    if (artifact.agentType !== expectedAgent) {
      throw new Error(
        `Artifact agent mismatch: expected ${expectedAgent}, found ${artifact.agentType}`
      );
    }

    return MutateActionOutputSchema.parse({
      ok: true,
      actionType: action.type,
      message: `Resolved ${artifact.agentType} resource "${artifact.title}".`,
      redirectUrl: `/artifacts/${artifact.id}?studentId=${encodeURIComponent(student.id)}`,
    });
  }

  if (action.type === "START_QUIZ") {
    const mod = await getModuleForStudent(student.id, action.moduleId);
    if (!mod) {
      throw new Error("Module not found or access denied for this student.");
    }

    return MutateActionOutputSchema.parse({
      ok: true,
      actionType: "START_QUIZ",
      message: `Initialized practice quiz for ${mod.subject.name}: ${mod.moduleName}.`,
      redirectUrl: `/quiz/${mod.id}?studentId=${encodeURIComponent(student.id)}`,
    });
  }

  // ASK_UZI_RULE
  const uziResult = await runUziSpecialist({
    studentId: student.id,
    question: action.question,
    ruleType: action.ruleType,
  });

  return MutateActionOutputSchema.parse({
    ok: true,
    actionType: "ASK_UZI_RULE",
    message: uziResult.answer,
    uziResult,
  });
}
