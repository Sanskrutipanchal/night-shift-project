import {
  FileDurableRunStore,
  DurableRunController,
  DurableRunWorker
} from "@future-agi/omega-core";

import { createRuntimeSetup } from "./runtime-setup.js";

const { runtime, mcp } = await createRuntimeSetup();

try {
  const store = new FileDurableRunStore(
    ".omega/durable-runs.json"
  );

  const controller = new DurableRunController({
    runtime,
    store
  });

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
  console.log("Worker summary:", JSON.stringify(result, null, 2));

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