import {
  EchoModelProvider,
  OmegaRuntime,
  ProviderRegistry,
  SkillRegistry,
  ToolRegistry,
  FileDurableRunStore,
  DurableRunController,
  type AgentSpec
} from "@future-agi/omega-core";

import agentJson from "../omega.agent.json" with { type: "json" };
import { scaffoldTools } from "../tools.js";
import { scaffoldSkills } from "../skills.js";

const agent = agentJson as AgentSpec;

const providers = new ProviderRegistry()
  .register(new EchoModelProvider());

const tools = new ToolRegistry();
for (const tool of scaffoldTools) tools.register(tool);

const skills = new SkillRegistry();
for (const skill of scaffoldSkills) skills.register(skill);

const runtime = new OmegaRuntime({ providers, tools, skills });

const store = new FileDurableRunStore(
  ".omega/interrupt-test-runs-2.json"
);

if ((await store.list()).length > 0) {
  throw new Error("Test store is not empty. Stop before reusing it.");
}

const controller = new DurableRunController({ runtime, store });

const submitted = await controller.submit(agent, {
  input: "Process interruption recovery test. Reply with exactly: INTERRUPT_RECOVERY_SUCCESS",
  sessionId: "interrupt-test-session",
  userId: "local-user",
  workspaceId: "local-workspace"
});

console.log("SUBMITTED:", submitted.id);

const claimed = await controller.claim(submitted.id, {
  workerId: "process-a",
  metadata: { test: "real-process-interruption" }
});

console.log("CLAIMED:", claimed.id);
console.log("STATUS:", claimed.status);
console.log("PROCESS A PID:", process.pid);
console.log("Process A is holding. Stop it from another PowerShell window.");

setInterval(() => {}, 1000);
