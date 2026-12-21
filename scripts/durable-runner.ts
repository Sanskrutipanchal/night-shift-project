
import {
  OmegaRuntime,
  ProviderRegistry,
  SkillRegistry,
  ToolRegistry,
  FileDurableRunStore,
  DurableRunController,
  DurableRunWorker,
  loadOmegaMcpServers,
  connectOmegaMcpServers,
  type AgentSpec,
  type GuardrailCheck
} from "@future-agi/omega-core";

import agentJson from "../omega.agent.json" with { type: "json" };
import { scaffoldTools } from "../tools.js";
import { scaffoldSkills } from "../skills.js";
import { TirionModelProvider } from "./tirion-model-provider.js";

const agent = agentJson as AgentSpec;

// Reuse the existing Echo provider.
const providers = new ProviderRegistry()
  .register(new TirionModelProvider());

// Reuse existing tools.
const tools = new ToolRegistry();
for (const tool of scaffoldTools) {
  tools.register(tool);
}

// Reuse existing skills.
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

console.log("Connected MCP tools:", mcp.tools.map(tool => tool.name));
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

// Create the runtime with the blocking guardrail.
const runtime = new OmegaRuntime({
  providers,
  tools,
  skills,
  guardrailChecks: [approvalGuardrail]
});
// Persistent storage.
const store = new FileDurableRunStore(
  ".omega/durable-runs.json"
);

// Durable controller.
const controller = new DurableRunController({
  runtime,
  store
});

// Submit one test run.
const submitted = await controller.submit(agent, {
  input: "Test durable execution. Reply with exactly: DURABLE_RUN_SUCCESS",
  sessionId: "durable-test-session",
  userId: "local-user",
  workspaceId: "local-workspace"
});

console.log("Submitted run:");
console.log(JSON.stringify(submitted, null, 2));

// Process the queued run.
const worker = new DurableRunWorker({
  controller,
  workerId: "night-crew-worker-1",
  pollIntervalMs: 1000,
  idleTimeoutMs: 30_000,
  recoverStaleAfterMs: 30_000
});

try {
  const completed = await worker.run();
  console.log("WORKER RESULT:", JSON.stringify(completed, null, 2));
  const savedRuns = await store.list();
  console.log("Saved run count:", savedRuns.length);
  console.log("Saved run statuses:", savedRuns.map(run => run.status));
  console.log("Worker completed:", completed);
  console.log(
  "Saved run statuses:",
  savedRuns.map(run => run.status)
);

  console.log("Worker result:");
  console.log(JSON.stringify(completed, null, 2));
} finally {
  await mcp.close();
  console.log("SonarCloud MCP connection closed.");
}