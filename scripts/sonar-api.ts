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

export type SonarResponse = {
  total: number;
  issues: SonarIssue[];
};

export function getSonarConfig() {
  let host = process.env.SONAR_HOST_URL?.trim();

  while (host?.endsWith("/")) {
    host = host.slice(0, -1);
  }

  const projectKey = process.env.SONAR_PROJECT_KEY;
  const token = process.env.SONAR_TOKEN;

  if (!host || !projectKey || !token) {
    throw new Error("Missing SonarCloud configuration. Check your .env file.");
  }

  return { host, projectKey, token };
}

export async function fetchSonarIssuesFromApi(
  host: string,
  projectKey: string,
  token: string,
  statuses?: string
): Promise<SonarResponse> {
  const url = new URL(`${host}/api/issues/search`);

  url.searchParams.set("componentKeys", projectKey);
  url.searchParams.set("p", "1");
  url.searchParams.set("ps", "100");

  if (statuses) {
    url.searchParams.set("statuses", statuses);
  }

  const response = await fetch(url, {
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: "application/json"
    }
  });

  if (!response.ok) {
    throw new Error(
      `SonarCloud API returned HTTP ${response.status}.`
    );
  }

  return await response.json() as SonarResponse;
}