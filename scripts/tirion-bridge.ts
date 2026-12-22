import path from "node:path";
import { spawn } from "node:child_process";

export interface TirionResult {
  success: boolean;
  response: string;
  sessionId?: string;
}

export async function runTirionPrompt(
  prompt: string,
  timeoutMs = 300_000
): Promise<TirionResult> {
  if (!prompt.trim()) {
    throw new Error("Tirion prompt cannot be empty.");
  }

  return new Promise((resolve, reject) => {
    const tirionExecutable = process.env.TIRION_EXECUTABLE;

    if (!tirionExecutable || !path.isAbsolute(tirionExecutable)) {
    throw new Error("TIRION_EXECUTABLE must be an absolute path.");
}

  const child = spawn(
  tirionExecutable,      [
        "--prompt",
        prompt,
        "--format",
        "jsonl",
        "--prompt-permission-mode",
        "fail-on-ask"
      ],
      {
        cwd: process.cwd(),
        shell: false,
        windowsHide: true
      }
    );

    let stdout = "";
    let stderr = "";
    let settled = false;

    const timer = setTimeout(() => {
      child.kill();
      finish(new Error("Tirion timed out."));
    }, timeoutMs);

    function finish(error?: Error, result?: TirionResult) {
      if (settled) return;
      settled = true;
      clearTimeout(timer);

      if (error) reject(error);
      else if (result) resolve(result);
    }

    child.stdout.setEncoding("utf8");
    child.stderr.setEncoding("utf8");

    child.stdout.on("data", (chunk: string) => {
      stdout += chunk;
    });

    child.stderr.on("data", (chunk: string) => {
      stderr += chunk;
    });

    child.on("error", (error) => {
      finish(error);
    });

    child.on("close", (code) => {
      if (code !== 0) {
        finish(
          new Error(
            `Tirion failed with exit code ${code}. ${stderr.slice(-2000)}`
          )
        );
        return;
      }

      try {
        const events = stdout
          .split(/\r?\n/)
          .filter(Boolean)
          .map((line) => JSON.parse(line));

        const completed = events.find(
          (event) => event.type === "completed"
        );

        const outcome = events.find(
          (event) => event.type === "run_outcome"
        );

        const response =
          completed?.data?.text ??
          events
            .filter((event) => event.type === "text_delta")
            .map((event) => event.data)
            .join("");

        const sessionId = events.find(
          (event) => event.type === "stream_header"
        )?.data?.session_id;

        if (!response || outcome?.data?.outcome?.status !== "completed") {
          finish(new Error("Tirion did not return a completed response."));
          return;
        }

        finish(undefined, {
          success: true,
          response,
          sessionId
        });
      } catch {
        finish(
          new Error(`Could not parse Tirion JSONL output. ${stderr.slice(-1000)}`)
        );
      }
    });
  });
}