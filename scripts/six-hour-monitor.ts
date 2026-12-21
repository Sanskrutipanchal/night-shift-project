import { appendFile, mkdir } from "node:fs/promises";
import path from "node:path";
import { setTimeout as sleep } from "node:timers/promises";

const host = process.env.SONAR_HOST_URL?.replace(/\/+$/, "");
const projectKey = process.env.SONAR_PROJECT_KEY;
const token = process.env.SONAR_TOKEN;

if (!host || !projectKey || !token) {
  throw new Error("Missing SonarCloud configuration. Check your .env file.");
}

const durationMs = Number(
  process.env.MONITOR_DURATION_MS ?? 6 * 60 * 60 * 1000
);
const intervalMs = Number(
  process.env.MONITOR_INTERVAL_MS ?? 5 * 60 * 1000
);
const startedAt = new Date();
const logDirectory = path.resolve("runs");
const logFile = path.join(logDirectory, "six-hour-monitor.jsonl");

await mkdir(logDirectory, { recursive: true });

async function record(event: Record<string, unknown>) {
  const entry = {
    timestamp: new Date().toISOString(),
    ...event
  };

  await appendFile(logFile, JSON.stringify(entry) + "\n", "utf8");
  console.log(JSON.stringify(entry));
}

await record({
  event: "monitor_started",
  project: projectKey,
  durationHours: 6,
  intervalMinutes: 5
});

const endAt = Date.now() + durationMs;
let checkNumber = 0;

while (Date.now() < endAt) {
  checkNumber++;

  try {
    const url = new URL(`${host}/api/qualitygates/project_status`);
    url.searchParams.set("projectKey", projectKey);

    const response = await fetch(url, {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/json"
      },
      signal: AbortSignal.timeout(30_000)
    });

    if (!response.ok) {
      throw new Error(`SonarCloud returned HTTP ${response.status}`);
    }

    const data = await response.json() as {
      projectStatus?: {
        status?: string;
        conditions?: Array<{
          metricKey: string;
          status: string;
          actualValue?: string;
        }>;
      };
    };

    await record({
      event: "quality_gate_check",
      checkNumber,
      status: data.projectStatus?.status ?? "UNKNOWN",
      conditions: data.projectStatus?.conditions ?? []
    });
  } catch (error) {
    await record({
      event: "quality_gate_check_failed",
      checkNumber,
      error: error instanceof Error ? error.message : String(error)
    });
  }

  const remaining = endAt - Date.now();

  if (remaining > 0) {
    await sleep(Math.min(intervalMs, remaining));
  }
}

await record({
  event: "monitor_completed",
  project: projectKey,
  totalChecks: checkNumber,
  startedAt: startedAt.toISOString(),
  completedAt: new Date().toISOString()
});