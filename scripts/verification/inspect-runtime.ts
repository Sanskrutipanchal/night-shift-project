import {
  FileDurableRunStore,
  DurableRunController,
  DurableRunWorker,
  createOmega
} from "@future-agi/omega-core";

const app = createOmega();

console.log("OmegaApp properties:", Object.keys(app));
console.log("OmegaApp run:", typeof app.run);
console.log("OmegaApp runtime:", typeof app.runtime);