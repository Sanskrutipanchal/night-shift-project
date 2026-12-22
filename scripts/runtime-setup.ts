import {
  OmegaRuntime,
  ProviderRegistry,
  SkillRegistry,
  ToolRegistry,
  loadOmegaMcpServers,
  connectOmegaMcpServers,
  type GuardrailCheck
} from "@future-agi/omega-core";

import { scaffoldTools } from "../tools.js";
import { scaffoldSkills } from "../skills.js";
import { TirionModelProvider } from "./tirion-model-provider.js";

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

  const allowedReadOnlyTools = new Set([
    "search_docs",
    "sonarcloud_issues"
  ]);

  const approvalGuardrail: GuardrailCheck = {
    id: "approval-for-external-actions",
    executionMode: "blocking",
    check: ({ stage, tool }) => {
      if (stage !== "tool_call" || !tool) {
        return { action: "pass" };
      }

      if (allowedReadOnlyTools.has(tool.name)) {
        return { action: "pass" };
      }

      return {
        action: "block",
        reason: `Tool "${tool.name}" is not approved for execution.`,
        message: "This operation is blocked pending human approval."
      };
    }
  };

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