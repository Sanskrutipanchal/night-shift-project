import { jsonObjectSchema, tool, type JsonObject } from "@future-agi/omega-core";
import { knowledgeBase } from "./knowledge-base.js";

const scaffoldToolInput = jsonObjectSchema({}, {
  additionalProperties: true,
  description: "Scaffolded tool input. Replace with a stricter schema before production."
});

const searchDocsInput = jsonObjectSchema(
  { query: { type: "string", minLength: 1, description: "Words to find in reviewed local support articles." } },
  {
    required: ["query"],
    additionalProperties: false,
    description: "Search the local support knowledge base."
  }
);

export const scaffoldTools = [
  tool({
    name: "approval_request",
    description: "Create a reviewable approval request before external action.",
    inputSchema: scaffoldToolInput,
    annotations: {
      title: "Approval Request",
      readOnly: false,
      destructive: false,
      idempotent: true,
      risk: "high",
      approval: {
        mode: "always",
        reason: "Generated approval or handoff tool stub must be reviewed before external action."
      },
      evidence: {
        required: true,
        kinds: ["argument_keys", "content_preview"],
        maxPreviewChars: 1200
      },
      provenance: {
        kind: "local",
        source: "omega init"
      }
    },
    async execute(input, context) {
      await context.learn({
        kind: "tool_success",
        content: "approval_request scaffold tool returned placeholder evidence. Replace it with a real implementation before production.",
        confidence: 0.7,
        source: "approval_request",
        tags: ["omega-init", "tool-stub", "approval_request"]
      });
      return scaffoldToolResult("approval_request", input, "approval_required");
    }
  }),
  tool({
    name: "search_docs",
    description: "Search reviewed documentation.",
    inputSchema: searchDocsInput,
    annotations: {
      title: "Search Docs",
      readOnly: true,
      destructive: false,
      idempotent: true,
      risk: "low",
      approval: {
        mode: "never",
        reason: "Generated read-only scaffold tool."
      },
      evidence: {
        required: true,
        kinds: ["argument_keys", "content_preview"],
        maxPreviewChars: 1200
      },
      provenance: {
        kind: "local",
        source: "omega init"
      }
    },
    async execute(input) {
      const query = typeof input.query === "string" ? input.query.trim() : "";
      if (!query) {
        return { tool: "search_docs", query, results: [], status: "no_query" };
      }

      const terms = [...new Set(query.toLowerCase().match(/[\\p{L}\\p{N}]+/gu) ?? [])];
      const results = knowledgeBase
        .map((article) => {
          const title = article.title.toLowerCase();
          const content = article.content.toLowerCase();
          const keywords = article.keywords.map((keyword) => keyword.toLowerCase());
          const score = terms.reduce((total, term) => {
            if (title.includes(term)) return total + 3;
            if (keywords.some((keyword) => keyword.includes(term))) return total + 2;
            if (content.includes(term)) return total + 1;
            return total;
          }, 0);
          return { article, score };
        })
        .filter(({ score }) => score > 0)
        .sort((left, right) => right.score - left.score || left.article.id.localeCompare(right.article.id))
        .slice(0, 5)
        .map(({ article, score }) => ({
          id: article.id,
          title: article.title,
          content: article.content,
          source: `local:${article.id}`,
          score
        }));

      return { tool: "search_docs", query, status: "ok", results };
    }
  }),
  tool({
    name: "create_ticket",
    description: "Draft or create a support ticket after approval policy is satisfied.",
    inputSchema: scaffoldToolInput,
    annotations: {
      title: "Create Ticket",
      readOnly: true,
      destructive: false,
      idempotent: true,
      risk: "low",
      approval: {
        mode: "never",
        reason: "Generated read-only scaffold tool."
      },
      evidence: {
        required: true,
        kinds: ["argument_keys", "content_preview"],
        maxPreviewChars: 1200
      },
      provenance: {
        kind: "local",
        source: "omega init"
      }
    },
    async execute(input, context) {
      await context.learn({
        kind: "tool_success",
        content: "create_ticket scaffold tool returned placeholder evidence. Replace it with a real implementation before production.",
        confidence: 0.7,
        source: "create_ticket",
        tags: ["omega-init", "tool-stub", "create_ticket"]
      });
      return scaffoldToolResult("create_ticket", input, "stubbed");
    }
  })
];

function scaffoldToolResult(name: string, input: JsonObject, status: string): JsonObject {
  return {
    tool: name,
    status,
    input,
    evidence: {
      source: "omega-init-scaffold",
      checkedAt: new Date().toISOString(),
      replaceBeforeProduction: true
    },
    next: "Replace this generated stub with a real connector or local tool implementation, then run eval and framework checks."
  };
}
