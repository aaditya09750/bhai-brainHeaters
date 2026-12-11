import { NextResponse } from "next/server";
import { getEnv } from "@/lib/config/env";
import { prisma } from "@/lib/database/prisma";

export async function GET() {
  const env = getEnv();
  try {
    await prisma.$queryRaw`SELECT 1`;
    return NextResponse.json({
      ok: true,
      db: "connected",
      aiMode: env.AI_MODE,
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        db: "unreachable",
        error: err instanceof Error ? err.message : "Database healthcheck failed",
      },
      { status: 503 }
    );
  }
}
