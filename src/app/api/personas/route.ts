import { NextRequest, NextResponse } from "next/server";
import { getStudentSnapshotPayload } from "@/lib/database/repositories/snapshot.repo";
import { listAllPersonas } from "@/lib/database/repositories/student.repo";

export async function GET(request: NextRequest) {
  try {
    const personas = await listAllPersonas();
    if (personas.length === 0) {
      return NextResponse.json(
        { error: "No seeded personas found. Run pnpm db:seed." },
        { status: 404 }
      );
    }

    const requested = request.nextUrl.searchParams.get("student") ?? "rohan";
    const target =
      personas.find(
        (p) => p.id === requested || p.slug.toLowerCase() === requested.toLowerCase()
      ) ?? personas[0]!;

    const activeSnapshot = await getStudentSnapshotPayload(target.id);
    if (!activeSnapshot) {
      return NextResponse.json({ error: "Student snapshot could not be loaded." }, { status: 404 });
    }

    return NextResponse.json({ personas, activeSnapshot });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to load personas" },
      { status: 500 }
    );
  }
}
