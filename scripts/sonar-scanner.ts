type SonarIssue = {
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

let host = process.env.SONAR_HOST_URL?.trim();

while (host?.endsWith("/")) {
  host = host.slice(0, -1);
}
const projectKey = process.env.SONAR_PROJECT_KEY;
const token = process.env.SONAR_TOKEN;

if (!host || !projectKey || !token) {
  throw new Error("Missing SonarQube configuration. Check your .env file.");
}

const url = new URL(`${host}/api/issues/search`);
url.searchParams.set("componentKeys", projectKey);
url.searchParams.set("p", "1");
url.searchParams.set("ps", "100");

const response = await fetch(url, {
  headers: {
    Authorization: `Bearer ${token}`,
    Accept: "application/json"
  }
});

if (!response.ok) {
  throw new Error(`SonarQube API returned HTTP ${response.status}. Check token permissions and project access.`);
}

const data = await response.json() as SonarResponse;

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
  throw new Error(`SonarCloud Quality Gate API returned HTTP ${qualityGateResponse.status}.`);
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
