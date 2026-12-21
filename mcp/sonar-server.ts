
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { fetchSonarIssues } from "../scripts/sonar-client.js";

const server = new McpServer({
  name: "night-shift-sonarcloud",
  version: "1.0.0"
});

server.registerTool(
  "sonarcloud_issues",
  {
    title: "SonarCloud Issues",
    description:
      "Fetch unresolved issues from the configured SonarCloud project. Read-only operation.",
    annotations: {
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: true
    }
  },
  async () => {
    try {
      const result = await fetchSonarIssues();

      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(result, null, 2)
          }
        ]
      };
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Unknown SonarCloud error";

      return {
        isError: true,
        content: [
          {
            type: "text",
            text: `SonarCloud retrieval failed: ${message}`
          }
        ]
      };
    }
  }
);

const transport = new StdioServerTransport();
await server.connect(transport);
