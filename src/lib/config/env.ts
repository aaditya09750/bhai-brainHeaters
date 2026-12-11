import { z } from "zod";

const EnvSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  DATABASE_URL: z.string().min(1).default("postgresql://bhai:bhai_password@localhost:5432/bhai_db"),
  AI_MODE: z.enum(["mock", "live"]).default("mock"),
  PRIMARY_PROVIDER: z.string().default("openrouter"),
  PRIMARY_MODEL: z.string().default("google/gemini-2.0-flash-001"),
  OPENROUTER_API_KEY: z.string().optional().default(""),
  FALLBACK_PROVIDER: z.string().default("groq"),
  FALLBACK_MODEL: z.string().default("llama-3.3-70b-versatile"),
  GROQ_API_KEY: z.string().optional().default(""),
  AI_REQUEST_TIMEOUT_MS: z.coerce.number().int().positive().default(20000),
  STUDENT_TIMEZONE: z.string().default("Asia/Kolkata"),
  ENABLE_FALLBACK_SIMULATOR: z
    .enum(["true", "false"])
    .default("false")
    .transform((v) => v === "true"),
  ENABLE_TRACE_DRAWER: z
    .enum(["true", "false"])
    .default("true")
    .transform((v) => v === "true"),
  ENABLE_AGENT_CACHE: z
    .enum(["true", "false"])
    .default("true")
    .transform((v) => v === "true"),
  CACHE_TTL_SECONDS: z.coerce.number().int().min(5).max(300).default(45),
});

export type AppEnv = z.infer<typeof EnvSchema>;

let cachedEnv: AppEnv | null = null;

export function getEnv(): AppEnv {
  if (cachedEnv && process.env.NODE_ENV !== "test") return cachedEnv;
  const parsed = EnvSchema.parse({
    NODE_ENV: process.env.NODE_ENV,
    DATABASE_URL: process.env.DATABASE_URL,
    AI_MODE: process.env.AI_MODE,
    PRIMARY_PROVIDER: process.env.PRIMARY_PROVIDER,
    PRIMARY_MODEL: process.env.PRIMARY_MODEL,
    OPENROUTER_API_KEY: process.env.OPENROUTER_API_KEY,
    FALLBACK_PROVIDER: process.env.FALLBACK_PROVIDER,
    FALLBACK_MODEL: process.env.FALLBACK_MODEL,
    GROQ_API_KEY: process.env.GROQ_API_KEY,
    AI_REQUEST_TIMEOUT_MS: process.env.AI_REQUEST_TIMEOUT_MS,
    STUDENT_TIMEZONE: process.env.STUDENT_TIMEZONE,
    ENABLE_FALLBACK_SIMULATOR: process.env.ENABLE_FALLBACK_SIMULATOR,
    ENABLE_TRACE_DRAWER: process.env.ENABLE_TRACE_DRAWER,
    ENABLE_AGENT_CACHE: process.env.ENABLE_AGENT_CACHE,
    CACHE_TTL_SECONDS: process.env.CACHE_TTL_SECONDS,
  });
  if (process.env.NODE_ENV !== "test") {
    cachedEnv = parsed;
  }
  return parsed;
}

export function resetEnvCache(): void {
  cachedEnv = null;
}
