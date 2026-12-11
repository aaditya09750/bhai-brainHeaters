import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { orchestrateBhaiTurn } from "@/lib/agent/orchestrator";
import { checkRateLimit } from "@/lib/observability/rate-limit";
import { getClientIp, parseJsonBody } from "@/lib/utils/http";
import type { StreamServerEvent } from "@/types/agent";

const BhaiChatRequestSchema = z.object({
  studentId: z.string().trim().min(1),
  query: z.string().trim().min(1).max(1200),
  conversationId: z.string().optional(),
  selectedSubjectName: z.string().optional(),
  simulateFallback: z.boolean().optional().default(false),
});

export async function POST(request: NextRequest) {
  const rate = checkRateLimit(`bhai:${getClientIp(request)}`, 35, 60_000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Rate limit exceeded. Please wait before sending more messages." },
      { status: 429, headers: { "Retry-After": String(rate.retryAfterSeconds) } }
    );
  }

  const parsedJson = await parseJsonBody(request);
  if (!parsedJson.ok) return parsedJson.response;

  let body: z.infer<typeof BhaiChatRequestSchema>;
  try {
    body = BhaiChatRequestSchema.parse(parsedJson.data);
  } catch (err) {
    if (err instanceof z.ZodError) {
      return NextResponse.json({ error: "Invalid request", issues: err.issues }, { status: 400 });
    }
    return NextResponse.json({ error: "Invalid request payload" }, { status: 400 });
  }

  const encoder = new TextEncoder();

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const send = (event: StreamServerEvent) => {
        controller.enqueue(encoder.encode(`data: ${JSON.stringify(event)}\n\n`));
      };

      try {
        await orchestrateBhaiTurn({
          studentIdOrSlug: body.studentId,
          query: body.query,
          conversationId: body.conversationId,
          selectedSubjectName: body.selectedSubjectName,
          simulateFallback: body.simulateFallback,
          onEvent: send,
        });
      } catch (err) {
        send({
          type: "error",
          message: err instanceof Error ? err.message : "Orchestrator error occurred",
        });
      } finally {
        controller.enqueue(encoder.encode("data: [DONE]\n\n"));
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
    },
  });
}
