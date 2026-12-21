
import {
  FileDurableRunStore,
  type AgentSpec
} from "@future-agi/omega-core";

import agentJson from "../omega.agent.json" with { type: "json" };

const store = new FileDurableRunStore(
  ".omega/recovery-test-runs.json"
);

const existing = await store.list();

if (existing.length > 0) {
  throw new Error(
    "Recovery test store is not empty. Refusing to overwrite it."
  );
}

const record = await store.create({
  agent: agentJson as AgentSpec,
  input: {
    input: "Recovery test. Reply with exactly: RECOVERY_SUCCESS",
    sessionId: "recovery-test-session",
    userId: "local-user",
    workspaceId: "local-workspace"
  },
  status: "running",
  metadata: {
    test: "synthetic-stale-run"
  }
});

console.log("Prepared recovery test:");
console.log({
  id: record.id,
  status: record.status,
  createdAt: record.createdAt,
  updatedAt: record.updatedAt
});
