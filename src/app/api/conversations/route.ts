import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  createConversationForStudent,
  listConversationsForStudent,
} from "@/lib/database/repositories/conversation.repo";
import { getStudentByIdOrSlug } from "@/lib/database/repositories/student.repo";

const CreateConversationSchema = z.object({
  studentId: z.string().min(1),
  title: z.string().max(120).optional(),
  defaultSubjectId: z.string().nullable().optional(),
});

export async function GET(request: NextRequest) {
  const studentParam = request.nextUrl.searchParams.get("studentId") ?? "";
  if (!studentParam) {
    return NextResponse.json({ error: "studentId query parameter is required" }, { status: 400 });
  }

  const student = await getStudentByIdOrSlug(studentParam);
  if (!student) {
    return NextResponse.json({ error: "Student not found" }, { status: 404 });
  }

  const conversations = await listConversationsForStudent(student.id);
  return NextResponse.json({ conversations });
}

export async function POST(request: NextRequest) {
  try {
    const body = CreateConversationSchema.parse(await request.json());
    const student = await getStudentByIdOrSlug(body.studentId);
    if (!student) {
      return NextResponse.json({ error: "Student not found" }, { status: 404 });
    }

    const created = await createConversationForStudent({
      studentId: student.id,
      title: body.title,
      defaultSubjectId: body.defaultSubjectId,
    });
    return NextResponse.json({ conversation: created }, { status: 201 });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return NextResponse.json({ error: "Invalid request", issues: err.issues }, { status: 400 });
    }
    return NextResponse.json({ error: "Failed to create conversation" }, { status: 500 });
  }
}
