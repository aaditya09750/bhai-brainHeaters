export type LogLevel = "info" | "warn" | "error";

export interface StructuredLogContext {
  requestId?: string;
  studentId?: string;
  conversationId?: string;
  traceId?: string;
  toolName?: string;
  durationMs?: number;
  provider?: string;
  errorCategory?: string;
  [key: string]: unknown;
}

const SECRET_KEYS = new Set(["apikey", "api_key", "authorization", "token", "secret", "password"]);

function redactValue(key: string, val: unknown): unknown {
  const normalized = key.toLowerCase();
  if (SECRET_KEYS.has(normalized) || normalized.includes("key") || normalized.includes("secret")) {
    return "[REDACTED]";
  }
  if (typeof val === "string" && val.startsWith("sk-")) {
    return "[REDACTED_KEY]";
  }
  return val;
}

function sanitizeContext(ctx: StructuredLogContext): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(ctx)) {
    if (v === undefined) continue;
    out[k] = redactValue(k, v);
  }
  return out;
}

export function logEvent(
  level: LogLevel,
  message: string,
  context: StructuredLogContext = {}
): void {
  const payload = {
    ts: new Date().toISOString(),
    level,
    message,
    ...sanitizeContext(context),
  };

  if (level === "error") {
    console.error(JSON.stringify(payload));
  } else if (level === "warn") {
    console.warn(JSON.stringify(payload));
  } else if (process.env.NODE_ENV !== "test") {
    console.info(JSON.stringify(payload));
  }
}
