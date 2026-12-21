import {
  EchoModelProvider,
  OmegaRuntime,
  ProviderRegistry,
  SkillRegistry,
  ToolRegistry,
  FileDurableRunStore,
  DurableRunController,
  DurableRunWorker,
  loadOmegaMcpServers,
  connectOmegaMcpServers
} from "@future-agi/omega-core";

import { scaffoldTools } from "../tools.js";
import { scaffoldSkills } from "../skills.js";

const store = new FileDurableRunStore(
  ".omega/interrupt-test-runs-2.json"
);

const existingRuns = await store.list();
if (existingRuns.length !== 1) {
  throw new Error(`Expected exactly one test run, found ${existingRuns.length}`);
}

const runId = existingRuns[0].id;

const providers = new ProviderRegistry()
  .register(new EchoModelProvider());

const tools = new ToolRegistry();
for (const tool of scaffoldTools) tools.register(tool);

const skills = new SkillRegistry();
for (const skill of scaffoldSkills) skills.register(skill);

const configuredServers = await loadOmegaMcpServers();
const sonarServers = configuredServers.filter(
  server => server.name === "sonarcloud"
);

if (sonarServers.length === 0) {
  throw new Error("SonarCloud MCP server is not configured.");
}

const mcp = await connectOmegaMcpServers(sonarServers);

try {
  for (const tool of mcp.tools) tools.register(tool);

  const runtime = new OmegaRuntime({ providers, tools, skills });
  const controller = new DurableRunController({ runtime, store });

  console.log("RUN ID:", runId);
  console.log("BEFORE:", (await store.get(runId))?.status);
  console.log("Waiting 6 seconds for the stale threshold...");
  await new Promise(resolve => setTimeout(resolve, 6000));

  const worker = new DurableRunWorker({
    controller,
    workerId: "process-b",
    recoverStaleAfterMs: 5000
  });

  const result = await worker.runOnce();

  console.log("WORKER RESULT:");
  console.log(JSON.stringify(result, null, 2));

  console.log("AFTER:");
  console.log(JSON.stringify(await store.get(runId), null, 2));
} finally {
  await mcp.close();
  console.log("SonarCloud MCP connection closed.");
}
