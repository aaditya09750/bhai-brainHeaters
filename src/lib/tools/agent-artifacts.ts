import { getArtifactsForStudent } from "@/lib/database/repositories/artifact.repo";
import {
  GetAgentArtifactsInputSchema,
  GetAgentArtifactsOutputSchema,
} from "@/lib/tools/schemas/tool-schemas";

export async function runGetAgentArtifacts(rawInput: unknown) {
  const input = GetAgentArtifactsInputSchema.parse(rawInput);
  const artifacts = await getArtifactsForStudent(input.studentId, input.subject);

  return GetAgentArtifactsOutputSchema.parse({
    artifacts,
    byAgent: {
      PLUTO: artifacts.filter((a) => a.agentType === "PLUTO"),
      KABIR: artifacts.filter((a) => a.agentType === "KABIR"),
      LILIC: artifacts.filter((a) => a.agentType === "LILIC"),
    },
  });
}
