import { createHash } from "crypto";
import { getEnv } from "@/lib/config/env";

interface CacheEntry<T> {
  value: T;
  expiresAt: number;
  studentId: string;
}

/**
 * Process-local short-TTL read cache (30-60s).
 * Note: For multi-instance horizontal scaling, swap this behind a Redis-compatible adapter.
 */
class StudentScopedTtlCache {
  private store = new Map<string, CacheEntry<unknown>>();

  private buildKey(studentId: string, namespace: string, args: unknown): string {
    const hash = createHash("sha256")
      .update(JSON.stringify(args ?? null))
      .digest("hex")
      .slice(0, 16);
    return `${studentId}:${namespace}:${hash}`;
  }

  get<T>(studentId: string, namespace: string, args: unknown): { hit: boolean; value: T | null } {
    const env = getEnv();
    if (!env.ENABLE_AGENT_CACHE) {
      return { hit: false, value: null };
    }
    const key = this.buildKey(studentId, namespace, args);
    const entry = this.store.get(key);
    if (!entry) {
      return { hit: false, value: null };
    }
    if (entry.studentId !== studentId || Date.now() > entry.expiresAt) {
      this.store.delete(key);
      return { hit: false, value: null };
    }
    return { hit: true, value: entry.value as T };
  }

  set<T>(studentId: string, namespace: string, args: unknown, value: T, ttlSeconds?: number): void {
    const env = getEnv();
    if (!env.ENABLE_AGENT_CACHE) return;
    const ttlMs = (ttlSeconds ?? env.CACHE_TTL_SECONDS) * 1000;
    const key = this.buildKey(studentId, namespace, args);
    this.store.set(key, {
      value,
      studentId,
      expiresAt: Date.now() + ttlMs,
    });
  }

  invalidateStudent(studentId: string): number {
    let removed = 0;
    for (const [key, entry] of this.store.entries()) {
      if (entry.studentId === studentId || key.startsWith(`${studentId}:`)) {
        this.store.delete(key);
        removed++;
      }
    }
    return removed;
  }

  clearAll(): void {
    this.store.clear();
  }
}

const globalForCache = globalThis as unknown as {
  agentReadCache: StudentScopedTtlCache | undefined;
};

export const agentReadCache = globalForCache.agentReadCache ?? new StudentScopedTtlCache();

if (process.env.NODE_ENV !== "production") {
  globalForCache.agentReadCache = agentReadCache;
}
