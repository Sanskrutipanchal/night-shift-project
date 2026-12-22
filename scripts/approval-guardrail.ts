import type { GuardrailCheck } from "@future-agi/omega-core";

export function createApprovalGuardrail(): GuardrailCheck {
  const allowedReadOnlyTools = new Set([
    "search_docs",
    "sonarcloud_issues"
  ]);

  return {
    id: "approval-for-external-actions",
    executionMode: "blocking",

    check: ({ stage, tool }) => {
      if (stage !== "tool_call" || !tool) {
        return { action: "pass" };
      }

      if (allowedReadOnlyTools.has(tool.name)) {
        return { action: "pass" };
      }

      return {
        action: "block",
        reason: `Tool "${tool.name}" is not approved for execution.`,
        message: "This operation is blocked pending human approval."
      };
    }
  };
}