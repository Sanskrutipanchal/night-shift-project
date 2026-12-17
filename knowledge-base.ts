export interface KnowledgeArticle {
  id: string;
  title: string;
  content: string;
  keywords: string[];
}

// Starter content is intentionally generic: replace it with reviewed Night Shift policies and facts.
export const knowledgeBase: KnowledgeArticle[] = [
  {
    id: "support-request-details",
    title: "What to include in a support request",
    content:
      "Describe the issue, what you were trying to do, the steps that led to it, when it happened, and how it affects your work. Include relevant non-sensitive error text. Do not send passwords, authentication codes, or payment-card details.",
    keywords: ["request", "issue", "problem", "error", "report", "support"]
  },
  {
    id: "basic-troubleshooting",
    title: "Basic troubleshooting before contacting support",
    content:
      "If it is safe to do so, note the exact steps to reproduce the problem and whether it persists after retrying once. Record the approximate time and any visible error message. Avoid repeated actions that could duplicate a payment, submission, or other consequential operation.",
    keywords: ["troubleshooting", "retry", "reproduce", "error", "payment", "duplicate"]
  },
  {
    id: "sensitive-information",
    title: "Protect sensitive information in support conversations",
    content:
      "Share only information needed to understand the issue. Never include passwords, one-time codes, private keys, or full payment-card details in a support request. If sensitive information was already shared, tell the support agent without repeating the value.",
    keywords: ["privacy", "sensitive", "security", "password", "code", "credentials"]
  }
];
