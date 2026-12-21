import { runTirionPrompt } from "./tirion-bridge.js";

const result = await runTirionPrompt(
  "Reply with exactly: OMEGA_TIRION_BRIDGE_WORKING"
);

console.log("Success:", result.success);
console.log("Response:", result.response);
console.log("Session:", result.sessionId ?? "Not provided");