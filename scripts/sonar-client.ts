
export type SonarIssue = {
  key: string;
  rule: string;
  severity?: string;
  component?: string;
  line?: number;
  message: string;
  type?: string;
  status?: string;
};

type SonarResponse = {
  total: number;
  issues: SonarIssue[];
};

export async function fetchSonarIssues() {
  let host = process.env.SONAR_HOST_URL?.trim();

  while (host?.endsWith("/")) {
    host = host.slice(0, -1);
  }

  const projectKey = process.env.SONAR_PROJECT_KEY;
  const token = process.env.SONAR_TOKEN;

  if (!host || !projectKey || !token) {
    throw new Error("Missing SonarCloud configuration. Check your .env file.");
  }

  const url = new URL(`${host}/api/issues/search`);
  url.searchParams.set("componentKeys", projectKey);
  url.searchParams.set("statuses", "OPEN,CONFIRMED,REOPENED");
  url.searchParams.set("p", "1");
  url.searchParams.set("ps", "100");

  const response = await fetch(url, {
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: "application/json"
    }
  });

  if (!response.ok) {
    throw new Error(`SonarCloud API returned HTTP ${response.status}.`);
  }

  const data = await response.json() as SonarResponse;

  return {
    project: projectKey,
    totalIssues: data.total,
    retrievedIssues: data.issues.length,
    issues: data.issues.map(issue => ({
      key: issue.key,
      rule: issue.rule,
      severity: issue.severity ?? null,
      type: issue.type ?? null,
      file: issue.component ?? null,
      line: issue.line ?? null,
      message: issue.message,
      status: issue.status ?? null
    }))
  };
}
