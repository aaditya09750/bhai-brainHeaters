import "@/lib/config/load-env";
import { prisma } from "@/lib/database/prisma";
import { runAgentEvaluationSuite } from "@/lib/evaluation/runner";

async function main() {
  console.log("\n=== Bhai Agentic Evaluation Suite (18 Scenarios) ===\n");
  const results = await runAgentEvaluationSuite();

  for (const r of results) {
    const icon = r.passed ? "PASS" : "FAIL";
    console.log(`[${icon}] #${String(r.id).padStart(2, "0")} ${r.name} — ${r.details}`);
  }

  const passedCount = results.filter((r) => r.passed).length;
  console.log(`\nSummary: ${passedCount}/${results.length} scenarios passed.\n`);

  await prisma.$disconnect();
  if (passedCount !== results.length) {
    process.exit(1);
  }
}

main().catch(async (err) => {
  console.error("Evaluation failed:", err);
  await prisma.$disconnect();
  process.exit(1);
});
