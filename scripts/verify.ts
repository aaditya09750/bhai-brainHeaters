import { execSync } from "node:child_process";

interface VerifyStep {
  label: string;
  command: string;
  env?: Record<string, string>;
}

const STEPS: VerifyStep[] = [
  { label: "Format", command: "pnpm format" },
  { label: "Lint", command: "pnpm lint" },
  { label: "Typecheck", command: "pnpm typecheck" },
  { label: "Unit Tests", command: "pnpm test" },
  {
    label: "DB Integration Tests",
    command: "pnpm test:integration",
    env: { RUN_DB_TESTS: "true" },
  },
  { label: "Agent Evaluation", command: "pnpm eval" },
  { label: "Production Build", command: "pnpm build" },
];

const startedAt = Date.now();

for (const [index, step] of STEPS.entries()) {
  const prefix = `[${index + 1}/${STEPS.length}]`;
  console.log(`\n=== ${prefix} ${step.label} (${step.command}) ===\n`);

  try {
    execSync(step.command, {
      stdio: "inherit",
      env: step.env ? { ...process.env, ...step.env } : process.env,
    });
  } catch (err) {
    const code =
      typeof err === "object" && err !== null && "status" in err && typeof err.status === "number"
        ? err.status
        : 1;
    console.error(`\n[VERIFY FAILED] Step ${prefix} "${step.label}" exited with code ${code}.`);
    process.exit(code);
  }
}

const seconds = ((Date.now() - startedAt) / 1000).toFixed(1);
console.log(`\n=== All ${STEPS.length} verification steps passed in ${seconds}s ===\n`);
