
import {
  OmegaRuntime,
  ProviderRegistry,
  SkillRegistry,
  ToolRegistry,
  type AgentSpec,
  type GuardrailCheck
} from "@future-agi/omega-core";

import { TirionModelProvider } from "./scripts/tirion-model-provider.js";

import agentJson from "./omega.agent.json" with { type: "json" };
import { scaffoldTools } from "./tools.js";
import { scaffoldSkills } from "./skills.js";

const agent = agentJson as AgentSpec;

const providers = new ProviderRegistry().register(new TirionModelProvider());

const tools = new ToolRegistry();
for (const tool of scaffoldTools) {
  tools.register(tool);
}

const skills = new SkillRegistry();
for (const skill of scaffoldSkills) {
  skills.register(skill);
}

// Only explicitly approved read-only tools are allowed.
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

const output = await runtime.run(agent, {
  input: "hello from my-night-shift",
  sessionId: "init-session",
  userId: "local-user",
  workspaceId: "local-workspace"
});

console.log(output.content);
console.error("Next: omega dev opens Studio, where you can run this agent and see each step.");
