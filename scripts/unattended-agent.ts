
import { appendFile, mkdir } from "node:fs/promises";
import path from "node:path";
import { setTimeout as sleep } from "node:timers/promises";

import {
  OmegaRuntime,
  ProviderRegistry,
  SkillRegistry,
  ToolRegistry,
  FileDurableRunStore,
  DurableRunController,
  DurableRunWorker,
  type AgentSpec,
  type GuardrailCheck
} from "@future-agi/omega-core";

import agentJson from "../omega.agent.json" with { type: "json" };
import { scaffoldTools } from "../tools.js";
import { scaffoldSkills } from "../skills.js";
import { TirionModelProvider } from "./tirion-model-provider.js";

const agent = agentJson as AgentSpec;

const tasks = [
  "Review the described architecture and identify reliability risks.",
  "Design a restart-recovery test plan for durable runs.",
  "Evaluate the approval and safety guardrail design.",
  "Review the text-only Tirion provider and its limitations.",
  "Propose useful observability metrics for worker execution.",
  "Design a practical failure-handling strategy.",
  "Review the project's configuration consistency.",
  "Propose a reproducible local setup and verification checklist.",
  "Evaluate the current SonarCloud monitoring approach.",
  "Identify gaps between the demo claims and implemented features.",
  "Suggest improvements to durable execution evidence.",
  "Write a concise technical architecture assessment."
];

const context = `
Project: My Night Shift.
Runtime: Omega.
Model provider: Tirion, text generation only.
Execution: FileDurableRunStore, DurableRunController,
DurableRunWorker.
Safety: unapproved external actions are blocked.
The provider does not implement native tool calling.
Do not claim repository inspection or tool execution.
Base conclusions only on this supplied context.
`;

const providers = new ProviderRegistry()
  .register(new TirionModelProvider());

const tools = new ToolRegistry();
for (const tool of scaffoldTools) tools.register(tool);

const skills = new SkillRegistry();
for (const skill of scaffoldSkills) skills.register(skill);

const guardrail: GuardrailCheck = {
  id: "approval-for-external-actions",
  executionMode: "blocking",
  check: ({ stage, tool }) => {
    if (stage !== "tool_call" || !tool) {
      return { action: "pass" };
    }

    if (["search_docs", "sonarcloud_issues"].includes(tool.name)) {
      return { action: "pass" };
    }

    return {
      action: "block",
      reason: "Unattended execution permits read-only tools only."
    };
  }
};

const runtime = new OmegaRuntime({
  providers,
  tools,
  skills,
  guardrailChecks: [guardrail]
});

const store = new FileDurableRunStore(
  ".omega/durable-runs.json"
);

const controller = new DurableRunController({
  runtime,
  store
});

const logDir = path.resolve("runs");
const logFile = path.join(logDir, "unattended-agent.jsonl");

await mkdir(logDir, { recursive: true });

async function log(event: Record<string, unknown>) {
  const entry = {
    timestamp: new Date().toISOString(),
    ...event
  };

  await appendFile(
    logFile,
    JSON.stringify(entry) + "\n",
    "utf8"
  );

  console.log(JSON.stringify(entry));
}

const durationMs = 6 * 60 * 60 * 1000;
const intervalMs = 5 * 60 * 1000;
const startedAt = Date.now();
let taskNumber = 0;

await log({ event: "agent_session_started" });

while (Date.now() - startedAt < durationMs) {
  const task = tasks[taskNumber % tasks.length];
  taskNumber++;

  try {
    await log({
      event: "task_submitted",
      taskNumber,
      task
    });

    await controller.submit(agent, {
      input: `${context}\n\nTask: ${task}`,
      sessionId: "unattended-night-shift",
      userId: "local-user",
      workspaceId: "local-workspace"
    });

    const worker = new DurableRunWorker({
      controller,
      workerId: "unattended-worker",
      pollIntervalMs: 1000,
      maxRuns: 1,
      recoverStaleAfterMs: 30000
    });

    const result = await worker.run();
    const runs = await store.list();
    const latestRun = runs[runs.length - 1];

    await log({
    event: "task_execution_finished",
    taskNumber,
    durableStatus: latestRun?.status ?? "unknown",
    workerResult: result
    });
  } catch (error) {
    await log({
      event: "task_execution_failed",
      taskNumber,
      error: error instanceof Error
        ? error.message
        : String(error)
    });
  }

  const remaining = durationMs - (Date.now() - startedAt);

  if (remaining > 0) {
    await sleep(Math.min(intervalMs, remaining));
  }
}

await log({
  event: "agent_session_completed",
  totalTasksSubmitted: taskNumber,
  durationHours: 6
});
