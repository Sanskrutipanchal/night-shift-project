import {
  OmegaRuntime,
  ProviderRegistry,
  SkillRegistry,
  ToolRegistry,
  loadOmegaMcpServers,
  connectOmegaMcpServers
} from "@future-agi/omega-core";

import { scaffoldTools } from "../tools.js";
import { scaffoldSkills } from "../skills.js";
import { TirionModelProvider } from "./tirion-model-provider.js";
import { createApprovalGuardrail } from "./approval-guardrail.js";

export async function createRuntimeSetup() {
  const providers = new ProviderRegistry()
    .register(new TirionModelProvider());

  const tools = new ToolRegistry();

  for (const tool of scaffoldTools) {
    tools.register(tool);
  }

  const skills = new SkillRegistry();

  for (const skill of scaffoldSkills) {
    skills.register(skill);
  }

  const configuredServers = await loadOmegaMcpServers();

  const sonarServers = configuredServers.filter(
    server => server.name === "sonarcloud"
  );

  if (sonarServers.length === 0) {
    throw new Error("SonarCloud MCP server is not configured.");
  }

  const mcp = await connectOmegaMcpServers(sonarServers);

  for (const tool of mcp.tools) {
    tools.register(tool);
  }

  const approvalGuardrail = createApprovalGuardrail();

  const runtime = new OmegaRuntime({
    providers,
    tools,
    skills,
    guardrailChecks: [approvalGuardrail]
  });

  return {
    runtime,
    tools,
    mcp
  };
}