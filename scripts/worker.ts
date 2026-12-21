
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
  type GuardrailCheck
} from "@future-agi/omega-core";

import { scaffoldTools } from "../tools.js";
import { scaffoldSkills } from "../skills.js";
import { TirionModelProvider } from "./tirion-model-provider.js";

// Register Tirion.
const providers = new ProviderRegistry()
  .register(new TirionModelProvider());

// Register local tools.
const tools = new ToolRegistry();
for (const tool of scaffoldTools) {
  tools.register(tool);
}

// Register skills.
const skills = new SkillRegistry();
for (const skill of scaffoldSkills) {
  skills.register(skill);
}

// Connect SonarCloud MCP.
const configuredServers = await loadOmegaMcpServers();

const sonarServers = configuredServers.filter(
  server => server.name === "sonarcloud"
);

if (sonarServers.length === 0) {
  throw new Error("SonarCloud MCP server is not configured.");
}

const mcp = await connectOmegaMcpServers(sonarServers);

try {
  for (const tool of mcp.tools) {
    tools.register(tool);
  }

  console.log(
    "Connected MCP tools:",
    mcp.tools.map(tool => tool.name)
  );

  // Keep external actions blocked unless explicitly approved.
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

  // Use exactly the same persistent store as durable-runner.ts.
  const store = new FileDurableRunStore(
    ".omega/durable-runs.json"
  );

  const controller = new DurableRunController({
    runtime,
    store
  });

  // Worker-only mode: does not submit another job.
  const worker = new DurableRunWorker({
    controller,
    workerId: "night-crew-recovery-worker-1",
    pollIntervalMs: 1000,
    idleTimeoutMs: 60_000,
    recoverStaleAfterMs: 30_000
  });

  console.log("Recovery worker started.");

  const result = await worker.run();

  console.log("Recovery worker stopped.");
  console.log(
    "Worker summary:",
    JSON.stringify(result, null, 2)
  );

  const savedRuns = await store.list();

  console.log("Saved run count:", savedRuns.length);
  console.log(
    "Saved run statuses:",
    savedRuns.map(run => ({
      id: run.id,
      status: run.status
    }))
  );
} finally {
  await mcp.close();
  console.log("SonarCloud MCP connection closed.");
}
