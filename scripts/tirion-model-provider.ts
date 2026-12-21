
import type {
  ModelProvider,
  ModelRequest,
  ModelResponse
} from "@future-agi/omega-core";

import { runTirionPrompt } from "../scripts/tirion-bridge.js";

export class TirionModelProvider implements ModelProvider {
  readonly id = "tirion";
  readonly supports = ["text"] as const;

  async generate(request: ModelRequest): Promise<ModelResponse> {
    const conversation = request.messages
      .map((message) => {
        const content =
          typeof message.content === "string"
            ? message.content
            : message.content
                .map((part) =>
                  part.type === "text" ? part.text : ""
                )
                .join("\n");

        return `${message.role}: ${content}`;
      })
      .join("\n\n");

    const prompt = [
      "You are the model provider for an Omega agent.",
      "Answer the latest request using the conversation below.",
      "Do not claim to have executed tools.",
      "",
      conversation
    ].join("\n");

    const result = await runTirionPrompt(prompt);

    return {
      content: result.response
    };
  }
}
