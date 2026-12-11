import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  getConversationMessagesForStudent,
  renameConversationForStudent,
} from "@/lib/database/repositories/conversation.repo";
import { getStudentByIdOrSlug } from "@/lib/database/repositories/student.repo";
import { parseJsonBody } from "@/lib/utils/http";

const RenameSchema = z.object({
  studentId: z.string().min(1),
  title: z.string().trim().min(1).max(120),
});

export async function GET(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const studentParam = request.nextUrl.searchParams.get("studentId") ?? "";
  if (!studentParam) {
    return NextResponse.json({ error: "studentId is required" }, { status: 400 });
  }

  const student = await getStudentByIdOrSlug(studentParam);
  if (!student) {
    return NextResponse.json({ error: "Student not found" }, { status: 404 });
  }

  const data = await getConversationMessagesForStudent(student.id, id);
  if (!data) {
    return NextResponse.json({ error: "Conversation not found" }, { status: 404 });
  }

  return NextResponse.json(data);
}

export async function PATCH(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const parsedBody = await parseJsonBody(request);
  if (!parsedBody.ok) return parsedBody.response;

  try {
    const { id } = await context.params;
    const body = RenameSchema.parse(parsedBody.data);
    const student = await getStudentByIdOrSlug(body.studentId);
    if (!student) {
      return NextResponse.json({ error: "Student not found" }, { status: 404 });
    }

    const updated = await renameConversationForStudent(student.id, id, body.title);
    if (!updated) {
      return NextResponse.json({ error: "Conversation not found" }, { status: 404 });
    }

    return NextResponse.json({ conversation: updated });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return NextResponse.json({ error: "Invalid request", issues: err.issues }, { status: 400 });
    }
    return NextResponse.json({ error: "Failed to rename conversation" }, { status: 500 });
  }
}
