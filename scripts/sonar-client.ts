import {
  getSonarConfig,
  fetchSonarIssuesFromApi
} from "./sonar-api.js";

export async function fetchSonarIssues() {
  const { host, projectKey, token } = getSonarConfig();

  const data = await fetchSonarIssuesFromApi(
    host,
    projectKey,
    token,
    "OPEN,CONFIRMED,REOPENED"
  );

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