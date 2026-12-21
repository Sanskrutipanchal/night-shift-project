import {
  OmegaRuntime,
  ProviderRegistry,
  SkillRegistry,
  ToolRegistry,
  FileDurableRunStore,
  DurableRunController,
  DurableRunWorker,
  type AgentSpec
} from "@future-agi/omega-core";

import agentJson from "../examples/recovery-test.json" with { type: "json" };
import { scaffoldTools } from "../tools.js";
import { scaffoldSkills } from "../skills.js";
import { TirionModelProvider } from "./tirion-model-provider.js";

const agent = agentJson as AgentSpec;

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

const runtime = new OmegaRuntime({
  providers,
  tools,
  skills
});

const store = new FileDurableRunStore(
  ".omega/durable-runs.json"
);

const controller = new DurableRunController({
  runtime,
  store
});

const submitted = await controller.submit(agent, {
  input: "Reply with exactly: RECOVERY_TEST_JOB_STARTED. Then provide a short explanation of what durable execution means.",
  sessionId: "recovery-test-session",
  userId: "local-user",
  workspaceId: "local-workspace"
});

console.log("RECOVERY TEST JOB SUBMITTED:");
console.log(JSON.stringify(submitted, null, 2));

const worker = new DurableRunWorker({
  controller,
  workerId: "recovery-test-worker",
  pollIntervalMs: 1000,
  idleTimeoutMs: 30000,
  recoverStaleAfterMs: 30000
});

const result = await worker.run();

console.log("RECOVERY TEST WORKER RESULT:");
console.log(JSON.stringify(result, null, 2));

const savedRuns = await store.list();

console.log("RECOVERY TEST RUN RECORDS:");
console.log(
  JSON.stringify(
    savedRuns.filter(run =>
      run.sessionId === "recovery-test-session"
    ),
    null,
    2
  )
);
