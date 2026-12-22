import {
  getSonarConfig,
  fetchSonarIssuesFromApi
} from "./sonar-api.js";

const { host, projectKey, token } = getSonarConfig();

const data = await fetchSonarIssuesFromApi(
  host,
  projectKey,
  token
);

console.log(JSON.stringify({
  project: projectKey,
  totalIssues: data.total,
  retrievedIssues: data.issues.length,
  issues: data.issues.map(issue => ({
    key: issue.key,
    rule: issue.rule,
    severity: issue.severity,
    type: issue.type,
    file: issue.component,
    line: issue.line,
    message: issue.message,
    status: issue.status
  }))
}, null, 2));

const qualityGateUrl = new URL(`${host}/api/qualitygates/project_status`);
qualityGateUrl.searchParams.set("projectKey", projectKey);

const qualityGateResponse = await fetch(qualityGateUrl, {
  headers: {
    Authorization: `Bearer ${token}`,
    Accept: "application/json"
  }
});

if (!qualityGateResponse.ok) {
  throw new Error(
    `SonarCloud Quality Gate API returned HTTP ${qualityGateResponse.status}.`
  );
}

const qualityGateData = await qualityGateResponse.json() as {
  projectStatus: {
    status: string;
    conditions: Array<{
      metricKey: string;
      status: string;
      actualValue?: string;
      errorThreshold?: string;
    }>;
  };
};

console.log("\nSONARCLOUD QUALITY GATE:");
console.log(JSON.stringify({
  project: projectKey,
  status: qualityGateData.projectStatus.status,
  conditions: qualityGateData.projectStatus.conditions
}, null, 2));