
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
  connectOmegaMcpServers,
  type AgentSpec
} from "@future-agi/omega-core";

import agentJson from "../omega.agent.json" with { type: "json" };
import { scaffoldTools } from "../tools.js";
import { scaffoldSkills } from "../skills.js";

const agent = agentJson as AgentSpec;

const providers = new ProviderRegistry()
  .register(new EchoModelProvider());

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

try {
  for (const tool of mcp.tools) {
    tools.register(tool);
  }

  const runtime = new OmegaRuntime({
    providers,
    tools,
    skills
  });

  const store = new FileDurableRunStore(
    ".omega/recovery-test-runs.json"
  );

  const controller = new DurableRunController({
    runtime,
    store
  });

  const worker = new DurableRunWorker({
    controller,
    workerId: "night-crew-recovery-test",
    recoverStaleAfterMs: 30_000
  });

  console.log("Before recovery:", (await store.list()).map(run => ({
    id: run.id,
    status: run.status
  })));

  const result = await worker.runOnce();

  console.log("Recovery worker result:");
  console.log(JSON.stringify(result, null, 2));

  console.log("After recovery:", (await store.list()).map(run => ({
    id: run.id,
    status: run.status,
    error: run.error
  })));
} finally {
  await mcp.close();
  console.log("SonarCloud MCP connection closed.");
}
