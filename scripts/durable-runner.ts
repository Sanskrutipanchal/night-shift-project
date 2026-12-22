import {
  FileDurableRunStore,
  DurableRunController,
  DurableRunWorker,
  type AgentSpec
} from "@future-agi/omega-core";

import agentJson from "../omega.agent.json" with { type: "json" };
import { createRuntimeSetup } from "./runtime-setup.js";

const agent = agentJson as AgentSpec;
const { runtime, mcp } = await createRuntimeSetup();

const store = new FileDurableRunStore(
  ".omega/durable-runs.json"
);

const controller = new DurableRunController({
  runtime,
  store
});

try {
  const submitted = await controller.submit(agent, {
    input: "Test durable execution. Reply with exactly: DURABLE_RUN_SUCCESS",
    sessionId: "durable-test-session",
    userId: "local-user",
    workspaceId: "local-workspace"
  });

  console.log("Submitted run:");
  console.log(JSON.stringify(submitted, null, 2));

  const worker = new DurableRunWorker({
    controller,
    workerId: "night-crew-worker-1",
    pollIntervalMs: 1000,
    idleTimeoutMs: 30_000,
    recoverStaleAfterMs: 30_000
  });

  const completed = await worker.run();

  console.log("WORKER RESULT:", JSON.stringify(completed, null, 2));

  const savedRuns = await store.list();

  console.log("Saved run count:", savedRuns.length);
  console.log(
    "Saved run statuses:",
    savedRuns.map(run => run.status)
  );
} finally {
  await mcp.close();
  console.log("SonarCloud MCP connection closed.");
}