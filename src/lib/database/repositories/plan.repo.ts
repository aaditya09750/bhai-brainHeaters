import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/database/prisma";
import { DEFAULT_TIMEZONE, getZonedDayBounds, toZonedDateKey } from "@/lib/constants/timezone";
import type {
  StudySlotSummary,
  StudyTaskSummary,
  TaskPriorityValue,
  TaskSourceValue,
  TaskStatusValue,
} from "@/types/student";

function mapTask(
  row: {
    id: string;
    subjectId: string | null;
    subject: { name: string } | null;
    title: string;
    description: string | null;
    scheduledAt: Date;
    durationMinutes: number;
    priority: TaskPriorityValue;
    status: TaskStatusValue;
    source: TaskSourceValue;
    previousState: unknown;
    completedAt: Date | null;
  },
  now: Date
): StudyTaskSummary {
  const isOverdue =
    (row.status === "TODO" || row.status === "IN_PROGRESS") && row.scheduledAt < now;
  const effectiveStatus: TaskStatusValue = isOverdue ? "OVERDUE" : row.status;

  return {
    id: row.id,
    subjectId: row.subjectId,
    subjectName: row.subject?.name ?? null,
    title: row.title,
    description: row.description,
    scheduledAt: row.scheduledAt.toISOString(),
    durationMinutes: row.durationMinutes,
    priority: row.priority,
    status: row.status,
    effectiveStatus,
    isOverdue,
    source: row.source,
    canUndo: row.previousState !== null && row.previousState !== undefined,
    completedAt: row.completedAt ? row.completedAt.toISOString() : null,
  };
}

export async function getStudyPlanForStudent(
  studentId: string,
  range: "today" | "3days" | "week" = "3days"
) {
  const student = await prisma.student.findUnique({
    where: { id: studentId },
    include: {
      subjects: { orderBy: [{ atktStatus: "desc" }, { examDate: "asc" }] },
      studyTasks: {
        where: { status: { not: "CANCELLED" } },
        include: { subject: { select: { name: true } } },
        orderBy: [{ scheduledAt: "asc" }, { priority: "asc" }],
      },
    },
  });

  if (!student) return null;

  const now = new Date();
  const tz = student.timezone || DEFAULT_TIMEZONE;
  const todayBounds = getZonedDayBounds(now, 0, tz);
  const offsetDays = range === "today" ? 0 : range === "3days" ? 2 : 6;
  const rangeEnd = getZonedDayBounds(now, offsetDays, tz).end;

  const mapped = student.studyTasks.map((t) => mapTask(t, now));

  const overdue = mapped.filter((t) => t.isOverdue);
  const today = mapped.filter(
    (t) =>
      !t.isOverdue &&
      t.status !== "COMPLETED" &&
      new Date(t.scheduledAt) >= todayBounds.start &&
      new Date(t.scheduledAt) <= todayBounds.end
  );
  const upcoming = mapped.filter(
    (t) =>
      !t.isOverdue &&
      t.status !== "COMPLETED" &&
      new Date(t.scheduledAt) > todayBounds.end &&
      new Date(t.scheduledAt) <= rangeEnd
  );
  const completed = mapped.filter((t) => t.status === "COMPLETED");

  // Available slots over the next 3 days based on dailyTargetMinutes
  const availableSlots: StudySlotSummary[] = [0, 1, 2].map((offset) => {
    const { start, dateKey } = getZonedDayBounds(now, offset, tz);
    const bookedMinutes = mapped
      .filter(
        (t) =>
          t.status !== "COMPLETED" &&
          t.status !== "CANCELLED" &&
          toZonedDateKey(new Date(t.scheduledAt), tz) === dateKey
      )
      .reduce((acc, t) => acc + t.durationMinutes, 0);
    const availableMinutes = Math.max(0, student.dailyTargetMinutes - bookedMinutes);
    const label =
      offset === 0
        ? "Today"
        : offset === 1
          ? "Tomorrow"
          : new Intl.DateTimeFormat("en-US", {
              timeZone: tz,
              weekday: "short",
              month: "short",
              day: "numeric",
            }).format(start);

    return {
      dateKey,
      label,
      availableMinutes,
      suggestedWindow: offset === 0 ? "20:00 – 22:00 IST" : "18:00 – 21:00 IST",
    };
  });

  const examDates = student.subjects
    .filter((s) => s.examDate !== null)
    .map((s) => ({
      subjectId: s.id,
      subjectName: s.name,
      atktStatus: s.atktStatus,
      examDate: s.examDate!.toISOString(),
    }));

  return {
    timezone: tz,
    range,
    overdue,
    today,
    upcoming,
    completed,
    availableSlots,
    examDates,
  };
}

export async function scheduleRevisionTasks(params: {
  studentId: string;
  subjectId?: string;
  tasks: Array<{
    title: string;
    description?: string;
    scheduledAt: Date;
    durationMinutes: number;
    priority: TaskPriorityValue;
    source: TaskSourceValue;
    idempotencyKey: string;
  }>;
}) {
  return prisma.$transaction(async (tx) => {
    if (params.subjectId) {
      const ownsSubject = await tx.subject.findFirst({
        where: { id: params.subjectId, studentId: params.studentId },
        select: { id: true },
      });
      if (!ownsSubject) {
        throw new Error("SUBJECT_OWNERSHIP_DENIED");
      }
    }

    const createdIds: string[] = [];
    let deduplicatedCount = 0;

    for (const item of params.tasks) {
      const existing = await tx.studyPlanTask.findUnique({
        where: {
          studentId_idempotencyKey: {
            studentId: params.studentId,
            idempotencyKey: item.idempotencyKey,
          },
        },
      });

      if (existing) {
        deduplicatedCount++;
        createdIds.push(existing.id);
        continue;
      }

      const created = await tx.studyPlanTask.create({
        data: {
          studentId: params.studentId,
          subjectId: params.subjectId ?? null,
          title: item.title,
          description: item.description ?? null,
          scheduledAt: item.scheduledAt,
          durationMinutes: item.durationMinutes,
          priority: item.priority,
          status: "TODO",
          source: item.source,
          idempotencyKey: item.idempotencyKey,
        },
      });
      createdIds.push(created.id);
    }

    return {
      taskIds: createdIds,
      deduplicated: deduplicatedCount === params.tasks.length && params.tasks.length > 0,
      insertedCount: params.tasks.length - deduplicatedCount,
    };
  });
}

export async function mutateTaskLifecycle(params: {
  studentId: string;
  taskId: string;
  action: "COMPLETE_TASK" | "REOPEN_TASK" | "RESCHEDULE_TASK" | "CANCEL_TASK" | "UNDO_TASK";
  newScheduledAt?: Date;
}) {
  return prisma.$transaction(async (tx) => {
    const existing = await tx.studyPlanTask.findFirst({
      where: { id: params.taskId, studentId: params.studentId },
    });
    if (!existing) return null;

    if (params.action === "UNDO_TASK") {
      const prev = existing.previousState as {
        status?: TaskStatusValue;
        scheduledAt?: string;
        completedAt?: string | null;
      } | null;
      if (!prev || !prev.status || !prev.scheduledAt) {
        return { task: existing, undone: false };
      }
      const restored = await tx.studyPlanTask.update({
        where: { id: existing.id },
        data: {
          status: prev.status,
          scheduledAt: new Date(prev.scheduledAt),
          completedAt: prev.completedAt ? new Date(prev.completedAt) : null,
          previousState: null as unknown as Prisma.InputJsonValue,
        },
      });
      return { task: restored, undone: true };
    }

    const snapshot: Prisma.InputJsonValue = {
      status: existing.status,
      scheduledAt: existing.scheduledAt.toISOString(),
      completedAt: existing.completedAt ? existing.completedAt.toISOString() : null,
    };

    if (params.action === "COMPLETE_TASK") {
      const updated = await tx.studyPlanTask.update({
        where: { id: existing.id },
        data: {
          status: "COMPLETED",
          completedAt: new Date(),
          previousState: snapshot,
        },
      });
      return { task: updated, undone: false };
    }

    if (params.action === "REOPEN_TASK") {
      const updated = await tx.studyPlanTask.update({
        where: { id: existing.id },
        data: {
          status: "TODO",
          completedAt: null,
          previousState: snapshot,
        },
      });
      return { task: updated, undone: false };
    }

    if (params.action === "RESCHEDULE_TASK") {
      const updated = await tx.studyPlanTask.update({
        where: { id: existing.id },
        data: {
          scheduledAt: params.newScheduledAt ?? new Date(Date.now() + 86_400_000),
          status: existing.status === "OVERDUE" ? "TODO" : existing.status,
          previousState: snapshot,
        },
      });
      return { task: updated, undone: false };
    }

    // CANCEL_TASK
    const updated = await tx.studyPlanTask.update({
      where: { id: existing.id },
      data: {
        status: "CANCELLED",
        previousState: snapshot,
      },
    });
    return { task: updated, undone: false };
  });
}
